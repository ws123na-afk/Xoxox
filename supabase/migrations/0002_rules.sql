-- Business rules, enforced in the database so no screen or script can skip them.

create function app.guard_settings() returns trigger language plpgsql as $$ begin new.updated_at := now(); new.updated_by := app.me(); return new; end $$;
create trigger guard before update on public.settings for each row execute function app.guard_settings();

-- Decisions: the category sets the rule. Only votes can approve or reject.
create function app.guard_decision() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.rule := case when new.category in ('payment','supplier_credit') then 'one_other' else 'all_three' end;
    new.status := 'open'; new.decided_at := null; return new;
  end if;
  if current_user = 'authenticated' then
    if old.status <> 'open' then raise exception 'This decision is closed and cannot be changed.'; end if;
    if new.status not in ('open','withdrawn') then raise exception 'A decision is approved or rejected by votes only.'; end if;
    if new.status = 'withdrawn' and app.me() is distinct from old.created_by then raise exception 'Only the person who raised a decision can withdraw it.'; end if;
    if (new.title, new.detail, new.category, new.amount, new.rule) is distinct from (old.title, old.detail, old.category, old.amount, old.rule)
       and exists (select 1 from public.votes where decision_id = old.id) then raise exception 'Voting has started, so the proposal cannot be edited. Withdraw it and raise a new one.'; end if;
    new.rule := case when new.category in ('payment','supplier_credit') then 'one_other' else 'all_three' end; new.decided_at := old.decided_at;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.decisions for each row execute function app.guard_decision();

create function app.guard_vote() returns trigger language plpgsql as $$
declare d public.decisions;
begin
  select * into d from public.decisions where id = new.decision_id;
  if d.id is null or d.status <> 'open' then raise exception 'Voting on this decision is closed.'; end if;
  if d.closes_on is not null and d.closes_on < current_date then raise exception 'The voting date has passed.'; end if;
  if d.rule = 'one_other' and d.created_by = new.member_id then raise exception 'You prepared this, so another shareholder has to approve it.'; end if;
  new.created_at := now(); return new;
end $$;
create trigger guard before insert on public.votes for each row execute function app.guard_vote();

create function app.count_votes() returns trigger language plpgsql security definer set search_path = '' as $$
declare d public.decisions; yes int; no int;
begin
  select * into d from public.decisions where id = new.decision_id for update;
  select count(*) filter (where choice = 'approve'), count(*) filter (where choice = 'reject') into yes, no from public.votes where decision_id = d.id;
  if no > 0 then update public.decisions set status = 'rejected', decided_at = now() where id = d.id;
  elsif (d.rule = 'one_other' and yes >= 1) or yes >= 3 then update public.decisions set status = 'approved', decided_at = now() where id = d.id; end if;
  return null;
end $$;
create trigger count_votes after insert on public.votes for each row execute function app.count_votes();
create trigger z_audit after insert on public.votes for each row execute function app.audit();

-- Tasks: blocked needs a reason, next action and person; completed needs evidence, finished dependencies and a second person.
create function app.guard_task() returns trigger language plpgsql as $$
declare open_deps text;
begin
  if tg_op = 'INSERT' then if new.status in ('review','completed') then new.status := 'not_started'; end if; new.submitted_by := null; new.verified_by := null; new.completed_at := null; return new; end if;
  new.submitted_by := old.submitted_by; new.verified_by := old.verified_by; new.completed_at := old.completed_at;
  if new.status = 'blocked' and (coalesce(trim(new.blocked_reason),'') = '' or coalesce(trim(new.next_action),'') = '' or new.responsible is null) then
    raise exception 'A blocked task needs a reason, a next action and a responsible person.'; end if;
  if new.status in ('review','completed') and coalesce(trim(new.evidence),'') = '' then raise exception 'Add completion evidence first, such as a document, a link or a recorded approval.'; end if;
  if new.status is distinct from old.status then
    if new.status = 'review' then new.submitted_by := app.me(); end if;
    if new.status = 'completed' then
      if old.status <> 'review' then raise exception 'Move the task to Ready for review first.'; end if;
      if old.submitted_by = app.me() then raise exception 'Another person has to verify this task.'; end if;
      select string_agg(coalesce(t.code, t.title), ', ') into open_deps from public.task_dependencies x join public.tasks t on t.id = x.depends_on where x.task_id = new.id and t.status not in ('completed','cancelled');
      if open_deps is not null then raise exception 'Finish these first: %', open_deps; end if;
      new.verified_by := app.me(); new.completed_at := now();
    elsif new.status not in ('review') then new.submitted_by := null; new.verified_by := null; new.completed_at := null; end if;
  elsif old.status = 'completed' and (new.evidence, new.title) is distinct from (old.evidence, old.title) then raise exception 'Reopen the task before editing it.';
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.tasks for each row execute function app.guard_task();

create function app.guard_dependency() returns trigger language plpgsql as $$
begin
  if exists (with recursive up(id) as (select new.depends_on union select d.depends_on from public.task_dependencies d join up on d.task_id = up.id) select 1 from up where id = new.task_id) then
    raise exception 'That would make the two tasks wait for each other.'; end if; return new;
end $$;
create trigger guard before insert on public.task_dependencies for each row execute function app.guard_dependency();

-- Money: whoever prepares an entry cannot approve it. Above the agreed threshold an approved all-three decision is required.
create function app.guard_ledger() returns trigger language plpgsql as $$
declare lim numeric; d public.decisions;
begin
  if tg_op = 'INSERT' then new.status := 'submitted'; new.approved_by := null; new.approved_at := null; return new; end if;
  new.approved_by := old.approved_by; new.approved_at := old.approved_at;
  if (new.kind, new.division, new.category, new.description, new.amount, new.vat, new.entry_date, new.counterparty, new.decision_id) is distinct from (old.kind, old.division, old.category, old.description, old.amount, old.vat, old.entry_date, old.counterparty, old.decision_id) then
    if old.status <> 'submitted' then raise exception 'Only an entry that is waiting for approval can be edited.'; end if;
    if app.me() is distinct from old.created_by then raise exception 'Only the person who prepared this entry can edit it.'; end if;
    if new.status <> old.status then raise exception 'Save the changes before asking for approval.'; end if;
  end if;
  if new.archived_at is distinct from old.archived_at and old.status in ('approved','settled') then raise exception 'Approved entries stay on the books.'; end if;
  if new.status is distinct from old.status then
    if new.status in ('approved','rejected') then
      if old.status <> 'submitted' then raise exception 'This entry has already been decided.'; end if;
      if app.me() is not distinct from old.created_by then raise exception 'You prepared this entry, so another shareholder has to decide it.'; end if;
      select spend_threshold into lim from public.settings;
      if new.status = 'approved' and new.kind = 'expense' and lim is not null and new.amount + new.vat >= lim then
        select * into d from public.decisions where id = new.decision_id;
        if d.id is null or d.status <> 'approved' or d.rule <> 'all_three' or coalesce(d.amount, 0) < new.amount + new.vat then raise exception 'This is at or above the agreed limit. Link a decision approved by all three that covers the amount.'; end if;
      end if;
      new.approved_by := app.me(); new.approved_at := now();
    elsif new.status = 'settled' then if old.status <> 'approved' then raise exception 'Only an approved entry can be marked as paid.'; end if;
    else raise exception 'An entry cannot go back to waiting.'; end if;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.ledger for each row execute function app.guard_ledger();

create function app.guard_contribution() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'submitted'; new.confirmed_by := null; return new; end if;
  if old.status <> 'submitted' then raise exception 'A decided contribution cannot be changed.'; end if;
  new.confirmed_by := null;
  if new.status <> 'submitted' then
    if app.me() = old.created_by or app.my_seat() = old.seat then raise exception 'Another shareholder has to confirm this contribution.'; end if;
    if (new.seat, new.amount, new.kind) is distinct from (old.seat, old.amount, old.kind) then raise exception 'Save the changes before confirming.'; end if;
    new.confirmed_by := app.me();
  end if; return new;
end $$;
create trigger guard before insert or update on public.contributions for each row execute function app.guard_contribution();

create function app.guard_supplier() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then if new.verification = 'verified' then new.verification := 'in_review'; end if; new.verified_by := null; return new; end if;
  new.verified_by := old.verified_by;
  if new.verification = 'verified' and old.verification <> 'verified' then
    if app.me() is not distinct from old.created_by then raise exception 'You prepared this supplier, so another person has to verify it.'; end if;
    if coalesce(trim(new.evidence),'') = '' then raise exception 'Record what was checked, such as the trade licence and bank letter.'; end if;
    new.verified_by := app.me();
  elsif new.verification <> 'verified' then new.verified_by := null; end if; return new;
end $$;
create trigger guard before insert or update on public.suppliers for each row execute function app.guard_supplier();

create function app.guard_po() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'draft'; new.approved_by := null; return new; end if;
  new.approved_by := old.approved_by;
  if old.status <> 'draft' and (new.supplier_id, new.amount, new.description) is distinct from (old.supplier_id, old.amount, old.description) then raise exception 'An approved purchase order cannot be edited. Cancel it and raise a new one.'; end if;
  if old.status = 'draft' and new.status not in ('draft','cancelled') then
    if new.status <> 'approved' then raise exception 'The purchase order has to be approved first.'; end if;
    if app.me() is not distinct from old.created_by then raise exception 'You prepared this order, so another shareholder has to approve it.'; end if;
    if (new.supplier_id, new.amount, new.description) is distinct from (old.supplier_id, old.amount, old.description) then raise exception 'Save the changes before approving.'; end if;
    if not exists (select 1 from public.suppliers where id = new.supplier_id and verification = 'verified') then raise exception 'The supplier has not been verified yet.'; end if;
    new.approved_by := app.me();
  elsif new.status = 'draft' and old.status <> 'draft' then raise exception 'An order cannot go back to draft.'; end if;
  if new.status = 'delivered' and old.status <> 'delivered' and coalesce(trim(new.inspection),'') = '' then raise exception 'Record the inspection result before delivery.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.purchase_orders for each row execute function app.guard_po();

-- Nothing goes on the public catalogue without a stated source for its compatibility.
create function app.guard_product() returns trigger language plpgsql as $$
begin if new.published and (coalesce(trim(new.fits),'') = '' or coalesce(trim(new.source_note),'') = '') then raise exception 'Before publishing, fill in what it fits and the document or catalogue that proves it.'; end if; return new; end $$;
create trigger guard before insert or update on public.products for each row execute function app.guard_product();

create sequence app.enquiry_no; 
create function app.guard_enquiry() returns trigger language plpgsql security definer set search_path = '' as $$
begin if tg_op = 'INSERT' then new.reference := 'OMX-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('app.enquiry_no')::text, 4, '0') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 3)); else new.reference := old.reference; end if; return new; end $$;
create trigger guard before insert or update on public.enquiries for each row execute function app.guard_enquiry();
revoke all on all functions in schema app from public; grant execute on all functions in schema app to authenticated;
