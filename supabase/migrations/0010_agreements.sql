-- Agreements with companies: customers, suppliers, partners, landlords.
-- One shareholder prepares an agreement, another signs it off once the signed document is attached. The end date and the notice
-- deadline are worked out from the term, so they cannot drift. An agreement that renews automatically rolls into its next period
-- in agreement_list instead of someone editing the end date by hand. Staff see agreements but never their value.
create table public.agreements (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), created_by uuid references public.members(id), updated_at timestamptz not null default now(), archived_at timestamptz,
  title text not null check (length(title) <= 300),
  kind text not null check (kind in ('customer','supplier','partner','distribution','service','nda','lease','other')),
  party text not null check (party in ('customer','supplier','other')),            -- set by the rule below from which counterparty is filled in
  customer_id uuid references public.customers(id), supplier_id uuid references public.suppliers(id), party_name text check (length(party_name) <= 300),
  check (num_nonnulls(customer_id, supplier_id, party_name) = 1),
  our_seat text check (our_seat in ('A','B','C')), their_signatory text check (length(their_signatory) <= 300),
  terms text,
  value numeric(14,2) check (value >= 0),                                            -- shareholders only, see the grants below
  starts_on date, term_months int check (term_months between 1 and 600), ends_on date, check (ends_on is null or starts_on is null or ends_on >= starts_on),
  renewal text not null default 'fixed' check (renewal in ('fixed','auto_renew','evergreen')),
  notice_days int check (notice_days between 0 and 3650), notice_by date,
  remind_days int not null default 30 check (remind_days between 1 and 365),
  status text not null default 'draft' check (status in ('draft','in_review','signed','terminated')),
  prepared_by uuid references public.members(id), signed_by uuid references public.members(id), signed_at timestamptz,
  terminated_reason text check (length(terminated_reason) <= 4000), terminated_on date
);
alter table public.files add column agreement_id uuid references public.agreements(id);
alter table public.files add constraint files_one_owner check (setup_id is null or agreement_id is null);

-- Staff read every column except the value; the value comes through app.agreement_value, which answers shareholders only.
alter table public.agreements enable row level security;
revoke all on public.agreements from anon, authenticated;
grant select (id, created_at, created_by, updated_at, archived_at, title, kind, party, customer_id, supplier_id, party_name, our_seat, their_signatory, terms, starts_on, term_months, ends_on, renewal, notice_days, notice_by, remind_days, status, prepared_by, signed_by, signed_at, terminated_reason, terminated_on) on public.agreements to authenticated;
grant insert, update on public.agreements to authenticated;   -- no delete: rows are archived, never erased
create policy read on public.agreements for select to authenticated using (app.is_member());
create policy add on public.agreements for insert to authenticated with check (app.is_shareholder());
create policy edit on public.agreements for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder());

create function app.agreement_value(a uuid) returns numeric language sql stable security definer set search_path = '' as
$$ select value from public.agreements where id = a and app.is_shareholder() $$;
create function app.agreement_has_document(a uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.files f where f.agreement_id = a and f.archived_at is null) $$;
/** End of the period that contains on_day. Only an automatic renewal moves past its first end date: one term at a time, from the start date. */
create function app.agreement_period_end(starts date, term int, ends date, renewal text, on_day date) returns date language sql immutable set search_path = '' as $$
  select case when renewal = 'auto_renew' and term is not null and starts is not null and ends is not null and ends < on_day then
    (select min(e) from (select (starts + make_interval(months => k * term))::date - 1 as e from generate_series(greatest(1, m / term), m / term + 2) k) x where e >= on_day)
  else ends end
  from (select (extract(year from age(on_day::timestamp, starts::timestamp)) * 12 + extract(month from age(on_day::timestamp, starts::timestamp)))::int as m) months
$$;

create function app.guard_agreement() returns trigger language plpgsql set search_path = '' as $$
declare
  content text[] := array['title','kind','customer_id','supplier_id','party_name','our_seat','their_signatory','terms','value','starts_on','term_months','ends_on','renewal','notice_days'];
  changed boolean := false;
begin
  if tg_op = 'UPDATE' and current_user <> 'authenticated' then return new; end if;  -- the document trigger records who attached a file
  new.party_name := nullif(trim(new.party_name), '');
  if num_nonnulls(new.customer_id, new.supplier_id, new.party_name) <> 1 then raise exception 'Choose one counterparty: a customer, a supplier, or the name of another company.'; end if;
  new.party := case when new.customer_id is not null then 'customer' when new.supplier_id is not null then 'supplier' else 'other' end;
  new.remind_days := coalesce(new.remind_days, 30);
  if new.renewal = 'evergreen' then
    if new.term_months is not null then raise exception 'An agreement with no end date has no term. Clear the term, or choose another renewal type.'; end if;
    new.ends_on := null;
  end if;
  if new.renewal = 'auto_renew' and new.term_months is null then raise exception 'An agreement that renews automatically needs its term in months, so the next period can be worked out.'; end if;
  if new.term_months is not null then
    if new.starts_on is null then raise exception 'Enter the start date, so the end date can be worked out from the term.'; end if;
    new.ends_on := (new.starts_on + make_interval(months => new.term_months))::date - 1;
  end if;
  new.notice_by := case when new.ends_on is not null and new.notice_days is not null then new.ends_on - new.notice_days end;

  if tg_op = 'INSERT' then
    new.status := 'draft'; new.prepared_by := app.me(); new.signed_by := null; new.signed_at := null; new.terminated_reason := null; new.terminated_on := null; return new;
  end if;

  new.prepared_by := old.prepared_by; new.signed_by := old.signed_by; new.signed_at := old.signed_at; new.terminated_on := old.terminated_on;
  select exists (select 1 from unnest(content) k where to_jsonb(new)->k is distinct from to_jsonb(old)->k) into changed;
  if old.status = 'terminated' and (changed or new.status <> old.status or new.terminated_reason is distinct from old.terminated_reason or new.remind_days <> old.remind_days) then
    raise exception 'A terminated agreement is final. If the parties sign again, add a new agreement.';
  end if;
  if changed then
    if old.status = 'signed' then raise exception 'A signed agreement cannot be changed. If new terms are agreed, terminate this one with the reason and add the new agreement.'; end if;
    new.prepared_by := app.me();   -- whoever last changed what is signed counts as its preparer
  end if;
  if new.terminated_reason is distinct from old.terminated_reason and old.status <> 'signed' then raise exception 'A reason for ending is recorded only on a signed agreement.'; end if;
  if new.archived_at is distinct from old.archived_at and old.status in ('in_review','signed') then raise exception 'This agreement stays on record. Send it back to draft, or terminate it if it was signed.'; end if;

  if new.status is distinct from old.status then
    if (old.status, new.status) not in (('draft','in_review'),('in_review','draft'),('in_review','signed'),('signed','terminated')) then
      raise exception 'An agreement moves from draft to review, then signed, then terminated.';
    end if;
    if new.status = 'signed' then
      if app.me() is not distinct from new.prepared_by then raise exception 'You prepared this agreement, so another shareholder has to sign it off.'; end if;
      if not app.agreement_has_document(new.id) then raise exception 'Attach the signed document first.'; end if;
      if new.starts_on is null or (new.renewal <> 'evergreen' and new.ends_on is null) then raise exception 'Enter the start date, and the term or the end date, before signing off.'; end if;
      new.signed_by := app.me(); new.signed_at := now();
    elsif new.status = 'terminated' then
      if coalesce(trim(new.terminated_reason), '') = '' then raise exception 'Say why the agreement ends: write the reason for ending, save it, then terminate.'; end if;
      new.terminated_on := (now() at time zone 'Asia/Dubai')::date;
    end if;
  end if;
  return new;
end $$;

-- A document stays with its agreement. Once the agreement is in review or signed it cannot be removed either.
-- Attaching a document before signing counts as preparing the agreement, so the person who attached it cannot sign it off.
create function app.guard_agreement_file() returns trigger language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  if tg_op = 'INSERT' then
    if new.agreement_id is null then return new; end if;
    select status into st from public.agreements where id = new.agreement_id;
    if st = 'terminated' then raise exception 'This agreement has ended, so no more documents can be added.'; end if;
    if st in ('draft','in_review') then update public.agreements set prepared_by = app.me() where id = new.agreement_id; end if;
    return new;
  end if;
  if new.agreement_id is distinct from old.agreement_id then raise exception 'A document stays with the agreement it was uploaded for.'; end if;
  if new.archived_at is distinct from old.archived_at and exists (select 1 from public.agreements where id = old.agreement_id and status <> 'draft') then raise exception 'This document belongs to an agreement in review or signed, so it stays on record.'; end if;
  return new;
end $$;
create function app.audit_agreement_file() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.agreement_id is not null then insert into public.audit_log(member_id, table_name, row_id, action, changes) values (app.me(), 'agreements', new.agreement_id, 'update', jsonb_build_object('document', jsonb_build_array(null, new.name))); end if;
  return null;
end $$;

create trigger a_stamp before insert or update on public.agreements for each row execute function app.stamp();
create trigger guard before insert or update on public.agreements for each row execute function app.guard_agreement();
create trigger z_audit after insert or update on public.agreements for each row execute function app.audit();
create trigger guard_agreement before insert or update on public.files for each row execute function app.guard_agreement_file();
create trigger z_audit_agreement after insert on public.files for each row execute function app.audit_agreement_file();
create index on public.agreements (status); create index on public.files (agreement_id);

-- What the dashboard lists. Derived dates and standing are computed on every read, so they never go stale.
-- standing: active, expiring (the notice deadline or end falls within remind_days) or ended; only for signed agreements.
create view public.agreement_list with (security_invoker = true) as
select a.id, a.created_at, a.created_by, a.updated_at, a.archived_at, a.title, a.kind, a.party, a.customer_id, a.supplier_id, a.party_name, a.our_seat, a.their_signatory, a.terms,
  app.agreement_value(a.id) as value, a.starts_on, a.term_months, a.ends_on, a.renewal, a.notice_days, a.notice_by, a.remind_days, a.status, a.prepared_by, a.signed_by, a.signed_at, a.terminated_reason, a.terminated_on,
  coalesce(c.name, s.name, a.party_name) as counterparty, p.ends, p.notice,
  case when a.status <> 'signed' then null when p.ends < p.today then 'ended' when least(p.notice, p.ends) - a.remind_days <= p.today then 'expiring' else 'active' end as standing
from public.agreements a
left join public.customers c on c.id = a.customer_id left join public.suppliers s on s.id = a.supplier_id
cross join lateral (select e.today, e.ends, e.ends - a.notice_days as notice from (select d.today, app.agreement_period_end(a.starts_on, a.term_months, a.ends_on, a.renewal, d.today) as ends from (select (now() at time zone 'Asia/Dubai')::date as today) d) e) p;
revoke all on public.agreement_list from anon, authenticated; grant select on public.agreement_list to authenticated;

revoke all on function app.agreement_value(uuid), app.agreement_has_document(uuid), app.agreement_period_end(date, int, date, text, date), app.guard_agreement(), app.guard_agreement_file(), app.audit_agreement_file() from public;
grant execute on function app.agreement_value(uuid), app.agreement_has_document(uuid), app.agreement_period_end(date, int, date, text, date) to authenticated;
