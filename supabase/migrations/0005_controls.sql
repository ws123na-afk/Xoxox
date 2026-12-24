-- Closes gaps found in the security review: one person could change or approve what a second person has to check.

-- Settings. The first limit can be set, and it can be lowered, by one shareholder. Raising or removing it needs a vote by all three.
alter table public.decisions drop constraint decisions_category_check;
alter table public.decisions add constraint decisions_category_check check (category in ('annual_budget','capital','share_change','borrowing','new_country','major_contract','inventory','hiring','large_spend','spending_limit','legal','payment','supplier_credit','other'));
create or replace function app.guard_settings() returns trigger language plpgsql as $$
declare agreed numeric;
begin
  if old.spend_threshold is not null and new.spend_threshold is distinct from old.spend_threshold then
    if new.spend_threshold is null then raise exception 'The spending limit can be changed but not removed.'; end if;
    if new.spend_threshold > old.spend_threshold then
      select amount into agreed from public.decisions where category = 'spending_limit' and status = 'approved' order by decided_at desc limit 1;
      if agreed is distinct from new.spend_threshold then raise exception 'All three shareholders have to agree before the spending limit goes up. Raise a decision in the category Spending limit with the new amount.'; end if;
    end if;
  end if;
  new.updated_at := now(); new.updated_by := app.me(); return new;
end $$;
create function app.audit_settings() returns trigger language plpgsql security definer set search_path = '' as $$
declare d jsonb;
begin
  select jsonb_object_agg(k, jsonb_build_array(to_jsonb(old)->k, to_jsonb(new)->k)) into d from jsonb_object_keys(to_jsonb(new)) k where k not in ('updated_at','updated_by') and to_jsonb(new)->k is distinct from to_jsonb(old)->k;
  if d is not null then insert into public.audit_log(member_id, table_name, action, changes) values (app.me(), 'settings', 'update', d); end if; return null;
end $$;
create trigger z_audit after update on public.settings for each row execute function app.audit_settings();

-- Decisions: only the person who raised a proposal edits it, and nobody does once voting has started.
create or replace function app.guard_decision() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.category = 'spending_limit' and new.amount is null then raise exception 'Enter the new spending limit as the amount.'; end if;
    new.rule := case when new.category in ('payment','supplier_credit') then 'one_other' else 'all_three' end;
    new.status := 'open'; new.decided_at := null; return new;
  end if;
  if current_user = 'authenticated' then
    if old.status <> 'open' then raise exception 'This decision is closed and cannot be changed.'; end if;
    if new.status not in ('open','withdrawn') then raise exception 'A decision is approved or rejected by votes only.'; end if;
    if new.status = 'withdrawn' and app.me() is distinct from old.created_by then raise exception 'Only the person who raised a decision can withdraw it.'; end if;
    new.rule := case when new.category in ('payment','supplier_credit') then 'one_other' else 'all_three' end; new.decided_at := old.decided_at;
    if (new.title, new.detail, new.category, new.amount, new.closes_on, new.archived_at) is distinct from (old.title, old.detail, old.category, old.amount, old.closes_on, old.archived_at) then
      if exists (select 1 from public.votes where decision_id = old.id) then raise exception 'Voting has started, so the proposal cannot be edited. Withdraw it and raise a new one.'; end if;
      if app.me() is distinct from old.created_by then raise exception 'Only the person who raised this decision can edit it.'; end if;
      if new.category = 'spending_limit' and new.amount is null then raise exception 'Enter the new spending limit as the amount.'; end if;
    end if;
  end if;
  return new;
end $$;

-- One approved decision covers its amount once, however many entries or orders point at it.
alter table public.purchase_orders add column decision_id uuid references public.decisions(id);
create function app.check_limit(total numeric, decision uuid, used_by text, me uuid) returns void language plpgsql set search_path = '' as $$
declare lim numeric; d public.decisions; used numeric;
begin
  select spend_threshold into lim from public.settings;
  if lim is null or (total < lim and decision is null) then return; end if;
  select * into d from public.decisions where id = decision for update;
  if d.id is null or d.status <> 'approved' then
    if total < lim then return; end if;
    raise exception 'This is at or above the agreed limit. Link a decision approved by all three that covers the amount.';
  end if;
  if used_by = 'ledger' then select coalesce(sum(amount + vat), 0) into used from public.ledger where decision_id = d.id and kind = 'expense' and status in ('approved','settled') and id <> me;
  else select coalesce(sum(amount), 0) into used from public.purchase_orders where decision_id = d.id and status not in ('draft','cancelled') and id <> me; end if;
  if total >= lim and (d.rule <> 'all_three' or coalesce(d.amount, 0) < total) then raise exception 'This is at or above the agreed limit. Link a decision approved by all three that covers the amount.'; end if;
  if used + total > coalesce(d.amount, 0) and used > 0 then raise exception 'That decision covers AED % and AED % of it is already used, so it does not cover this amount.', coalesce(d.amount, 0), used; end if;
end $$;

create or replace function app.guard_ledger() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'submitted'; new.approved_by := null; new.approved_at := null; return new; end if;
  new.approved_by := old.approved_by; new.approved_at := old.approved_at;
  if (new.kind, new.division, new.category, new.description, new.amount, new.vat, new.entry_date, new.counterparty, new.decision_id) is distinct from (old.kind, old.division, old.category, old.description, old.amount, old.vat, old.entry_date, old.counterparty, old.decision_id) then
    if old.status <> 'submitted' then raise exception 'Only an entry that is waiting for approval can be edited.'; end if;
    if app.me() is distinct from old.created_by then raise exception 'Only the person who prepared this entry can edit it.'; end if;
    if new.status <> old.status then raise exception 'Save the changes before asking for approval.'; end if;
  end if;
  if new.archived_at is distinct from old.archived_at then
    if old.status in ('approved','settled') then raise exception 'Approved entries stay on the books.'; end if;
    if app.me() is distinct from old.created_by then raise exception 'Only the person who prepared this entry can archive it.'; end if;
  end if;
  if new.status is distinct from old.status then
    if new.status in ('approved','rejected') then
      if old.status <> 'submitted' then raise exception 'This entry has already been decided.'; end if;
      if app.me() is not distinct from old.created_by then raise exception 'You prepared this entry, so another shareholder has to decide it.'; end if;
      if new.status = 'approved' and new.kind = 'expense' then perform app.check_limit(new.amount + new.vat, new.decision_id, 'ledger', new.id); end if;
      new.approved_by := app.me(); new.approved_at := now();
    elsif new.status = 'settled' then if old.status <> 'approved' then raise exception 'Only an approved entry can be marked as paid.'; end if;
    else raise exception 'An entry cannot go back to waiting.'; end if;
  end if;
  return new;
end $$;

create or replace function app.guard_contribution() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'submitted'; new.confirmed_by := null; return new; end if;
  if old.status <> 'submitted' then raise exception 'A decided contribution cannot be changed.'; end if;
  new.confirmed_by := null;
  if (new.seat, new.amount, new.kind, new.contributed_on, new.note, new.archived_at) is distinct from (old.seat, old.amount, old.kind, old.contributed_on, old.note, old.archived_at) then
    if app.me() is distinct from old.created_by then raise exception 'Only the person who recorded this contribution can edit it.'; end if;
    if new.status <> 'submitted' then raise exception 'Save the changes before confirming.'; end if;
  end if;
  if new.status <> 'submitted' then
    if app.me() is not distinct from old.created_by or app.my_seat() = old.seat then raise exception 'Another shareholder has to confirm this contribution.'; end if;
    new.confirmed_by := app.me();
  end if; return new;
end $$;

-- Suppliers: a change to a verified supplier sends it back for checking, and whoever changed it last cannot verify it.
alter table public.suppliers add column prepared_by uuid references public.members(id);
create or replace function app.guard_supplier() returns trigger language plpgsql as $$
declare edited boolean; -- the person who verifies writes down what was checked, so evidence alone does not make them the preparer
begin
  if tg_op = 'INSERT' then if new.verification = 'verified' then new.verification := 'in_review'; end if; new.verified_by := null; new.prepared_by := app.me(); return new; end if;
  edited := (new.name, new.country, new.brands, new.contact_name, new.email, new.phone, new.terms, new.warranty) is distinct from (old.name, old.country, old.brands, old.contact_name, old.email, old.phone, old.terms, old.warranty);
  new.verified_by := old.verified_by; new.prepared_by := case when edited then app.me() else old.prepared_by end;
  if new.verification = 'verified' and old.verification <> 'verified' then
    if app.me() is not distinct from coalesce(new.prepared_by, old.created_by) then raise exception 'You prepared this supplier, so another person has to verify it.'; end if;
    if coalesce(trim(new.evidence),'') = '' then raise exception 'Record what was checked, such as the trade licence and bank letter.'; end if;
    new.verified_by := app.me();
  elsif new.verification = 'verified' and (edited or new.evidence is distinct from old.evidence) then new.verification := 'in_review'; new.verified_by := null;
  elsif new.verification <> 'verified' then new.verified_by := null; end if;
  return new;
end $$;

-- Purchase orders move one step at a time. Delivered and cancelled are final.
create or replace function app.guard_po() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'draft'; new.approved_by := null; return new; end if;
  new.approved_by := old.approved_by;
  if (new.number, new.supplier_id, new.quotation_id, new.decision_id, new.amount, new.description, new.archived_at) is distinct from (old.number, old.supplier_id, old.quotation_id, old.decision_id, old.amount, old.description, old.archived_at) then
    if old.status <> 'draft' then raise exception 'An approved purchase order cannot be edited. Cancel it and raise a new one.'; end if;
    if app.me() is distinct from old.created_by then raise exception 'Only the person who prepared this order can edit it.'; end if;
    if new.status <> 'draft' then raise exception 'Save the changes before approving.'; end if;
  end if;
  if old.status in ('delivered','cancelled') and (new.status, new.inspection, new.expected_on) is distinct from (old.status, old.inspection, old.expected_on) then raise exception 'This order is closed and cannot be changed. Raise a new one.'; end if;
  if new.status = old.status then return new; end if;
  if new.status = 'draft' then raise exception 'An order cannot go back to draft.'; end if;
  if new.status = 'delivered' and coalesce(trim(new.inspection),'') = '' then raise exception 'Record the inspection result before delivery.'; end if;
  if old.status = 'draft' and new.status not in ('approved','cancelled') then raise exception 'The purchase order has to be approved first.'; end if;
  if new.status <> 'cancelled' and (old.status, new.status) not in (('draft','approved'),('approved','ordered'),('ordered','received'),('received','inspected'),('inspected','delivered')) then raise exception 'An order moves one step at a time: approved, ordered, received, inspected, delivered.'; end if;
  if new.status = 'approved' then
    if app.me() is not distinct from old.created_by then raise exception 'You prepared this order, so another shareholder has to approve it.'; end if;
    if not exists (select 1 from public.suppliers where id = new.supplier_id and verification = 'verified') then raise exception 'The supplier has not been verified yet.'; end if;
    perform app.check_limit(new.amount, new.decision_id, 'purchase_orders', new.id);
    new.approved_by := app.me();
  end if;
  return new;
end $$;

-- Files cannot be swapped or renamed after upload.
create or replace function app.guard_setup_file() returns trigger language plpgsql as $$
begin
  if new.setup_id is distinct from old.setup_id then raise exception 'A document stays with the item it was uploaded for.'; end if;
  if (new.name, new.mime, new.size, new.path, new.enquiry_id) is distinct from (old.name, old.mime, old.size, old.path, old.enquiry_id) then raise exception 'A document cannot be changed after it is uploaded. Upload the new version as well.'; end if;
  if new.archived_at is distinct from old.archived_at and exists (select 1 from public.setup_items where id = old.setup_id and status in ('review','completed','not_required')) then raise exception 'This document is evidence and stays on record.'; end if;
  return new;
end $$;

-- An item that needs both other shareholders cannot be lowered to one.
create function app.guard_setup_rule() returns trigger language plpgsql as $$
begin if old.confirm_rule = 'all_three' and new.confirm_rule <> 'all_three' then raise exception 'This item needs all three shareholders, and that cannot be lowered.'; end if; return new; end $$;
create trigger b_guard_rule before update on public.setup_items for each row execute function app.guard_setup_rule();

-- Staff accounts do not see money, private files or the history. Shareholders see everything.
drop policy read on public.ledger; create policy read on public.ledger for select to authenticated using (app.is_shareholder());
drop policy read on public.contributions; create policy read on public.contributions for select to authenticated using (app.is_shareholder());
drop policy read on public.files; create policy read on public.files for select to authenticated using (app.is_shareholder());
drop policy read on public.audit_log; create policy read on public.audit_log for select to authenticated using (app.is_shareholder());
drop policy read on public.comments; create policy read on public.comments for select to authenticated using (app.is_member() and (table_name <> 'ledger' or app.is_shareholder()));

revoke all on all functions in schema app from public; grant execute on all functions in schema app to authenticated;
