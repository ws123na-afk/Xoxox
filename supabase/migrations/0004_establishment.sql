-- Company establishment: what still has to be done before the company can operate.
-- An item closes only with evidence, finished dependencies and confirmation by other shareholders. No status change alone can close it.
create table public.setup_items (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), created_by uuid references public.members(id), updated_at timestamptz not null default now(), archived_at timestamptz,
  code text unique, title text not null,
  area text not null check (area in ('legal','banking','taxation','mainland_trading','customs','technology','supplier_management','marketing','finance','customer_acquisition')),
  description text, owners text[] not null check (cardinality(owners) > 0 and owners <@ array['A','B','C']), backup text check (backup in ('A','B','C')),
  priority text not null default 'P1' check (priority in ('P0','P1','P2','P3')),
  day_from int check (day_from between 1 and 365), day_to int check (day_to between 1 and 365), due_date date, check (day_from is null or day_to is null or day_to >= day_from),
  estimated_cost numeric(14,2) check (estimated_cost >= 0), actual_cost numeric(14,2) check (actual_cost >= 0),
  authority text, official_url text check (official_url ~ '^https://[^[:space:]]+$'), application_ref text,
  approval text not null default 'not_applied' check (approval in ('not_needed','not_applied','applied','approved','rejected')),
  renews_on date, expires_on date,
  evidence text, blocked_reason text, next_action text, responsible text check (responsible in ('A','B','C')),
  outcome text not null default 'done' check (outcome in ('done','not_required')),
  confirm_rule text not null default 'one_other' check (confirm_rule in ('one_other','all_three')),
  status text not null default 'pending' check (status in ('pending','to_verify','in_progress','waiting','blocked','review','completed','not_required')),
  round int not null default 0, submitted_by uuid references public.members(id), completed_at timestamptz
);
create table public.setup_dependencies (item_id uuid not null references public.setup_items(id), depends_on uuid not null references public.setup_items(id), primary key (item_id, depends_on), check (item_id <> depends_on));
-- A confirmation belongs to one round. Changing the evidence starts a new round, so an old confirmation never covers new facts.
create table public.setup_confirmations (id uuid primary key default gen_random_uuid(), item_id uuid not null references public.setup_items(id), round int not null default 0, member_id uuid not null default app.me() references public.members(id), note text check (length(note) <= 1000), created_at timestamptz not null default now(), unique (item_id, round, member_id));
alter table public.files add column setup_id uuid references public.setup_items(id);
alter table public.settings add column setup_starts date;
grant update (setup_starts) on public.settings to authenticated;
alter table public.comments drop constraint comments_table_name_check;
alter table public.comments add constraint comments_table_name_check check (table_name in ('tasks','decisions','ledger','setup_items'));

alter table public.setup_items enable row level security; alter table public.setup_dependencies enable row level security; alter table public.setup_confirmations enable row level security;
revoke all on public.setup_items, public.setup_dependencies, public.setup_confirmations from anon, authenticated;
grant select, insert, update on public.setup_items to authenticated;
grant select, insert, delete on public.setup_dependencies to authenticated;
grant select on public.setup_confirmations to authenticated; grant insert (item_id, note) on public.setup_confirmations to authenticated;
create policy read on public.setup_items for select to authenticated using (app.is_member());
create policy add on public.setup_items for insert to authenticated with check (app.is_shareholder());
create policy edit on public.setup_items for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder());
create policy read on public.setup_dependencies for select to authenticated using (app.is_member());
create policy add on public.setup_dependencies for insert to authenticated with check (app.is_shareholder());
create policy remove on public.setup_dependencies for delete to authenticated using (app.is_shareholder());
create policy read on public.setup_confirmations for select to authenticated using (app.is_member());
create policy own on public.setup_confirmations for insert to authenticated with check (app.is_shareholder() and member_id = app.me());

create function app.setup_open_deps(item uuid) returns text language sql stable set search_path = '' as
$$ select string_agg(coalesce(i.code || ' ', '') || i.title, ', ' order by i.code) from public.setup_dependencies d join public.setup_items i on i.id = d.depends_on where d.item_id = item and i.status not in ('completed','not_required') $$;
create function app.setup_has_evidence(item public.setup_items) returns boolean language sql stable set search_path = '' as
$$ select coalesce(trim(item.evidence), '') <> '' or exists (select 1 from public.files f where f.setup_id = item.id and f.archived_at is null) $$;

create function app.guard_setup() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.status not in ('pending','to_verify') then new.status := 'pending'; end if;
    new.round := 0; new.submitted_by := null; new.completed_at := null; return new;
  end if;
  if current_user <> 'authenticated' then return new; end if;  -- the confirmation trigger closes items
  new.round := old.round; new.submitted_by := old.submitted_by; new.completed_at := old.completed_at;
  if new.archived_at is distinct from old.archived_at then raise exception 'Setup items stay on record. If this one does not apply, set the result to Not required and ask for confirmation.'; end if;
  if (new.title, new.area, new.description, new.evidence, new.outcome, new.confirm_rule, new.application_ref, new.approval, new.official_url, new.authority) is distinct from (old.title, old.area, old.description, old.evidence, old.outcome, old.confirm_rule, old.application_ref, old.approval, old.official_url, old.authority) then
    if old.status in ('completed','not_required') then raise exception 'Reopen this item before changing what was confirmed.'; end if;
    new.round := old.round + 1;
    if old.status = 'review' and new.status = 'review' then new.submitted_by := app.me(); end if;
  end if;
  if new.status in ('completed','not_required') and new.status <> old.status then raise exception 'An item closes only when the other shareholders confirm it.'; end if;
  if new.status = 'blocked' and (coalesce(trim(new.blocked_reason),'') = '' or coalesce(trim(new.next_action),'') = '' or new.responsible is null) then raise exception 'A blocked item needs a reason, a next action and the person who acts next.'; end if;
  if new.status = 'review' and not app.setup_has_evidence(new) then raise exception 'Add evidence first: upload the document, or write what proves it.'; end if;
  if new.status is distinct from old.status then
    new.completed_at := null;
    if new.status = 'review' then new.round := old.round + 1; new.submitted_by := app.me(); else new.submitted_by := null; end if;
  end if;
  return new;
end $$;

create function app.guard_setup_dependency() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.setup_items where id = coalesce(new.item_id, old.item_id) and status in ('completed','not_required')) then raise exception 'Reopen this item before changing what it waits for.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if exists (with recursive up(id) as (select new.depends_on union select d.depends_on from public.setup_dependencies d join up on d.item_id = up.id) select 1 from up where id = new.item_id) then raise exception 'That would make the two items wait for each other.'; end if;
  return new;
end $$;

create function app.guard_setup_confirmation() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.setup_items; waits text;
begin
  select * into i from public.setup_items where id = new.item_id for update;
  if i.id is null or i.status <> 'review' then raise exception 'This item is not waiting for confirmation.'; end if;
  if i.submitted_by = app.me() then raise exception 'You submitted this, so another shareholder has to confirm it.'; end if;
  if not app.setup_has_evidence(i) then raise exception 'There is no evidence on this item yet.'; end if;
  if i.outcome = 'done' then waits := app.setup_open_deps(i.id); if waits is not null then raise exception 'Finish these first: %', waits; end if; end if;
  new.member_id := app.me(); new.round := i.round; new.created_at := now(); return new;
end $$;
create function app.count_setup_confirmations() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.setup_items; missing int;
begin
  select * into i from public.setup_items where id = new.item_id for update;
  select count(*) into missing from public.members m where m.role = 'shareholder' and m.id is distinct from i.submitted_by and not exists (select 1 from public.setup_confirmations c where c.item_id = i.id and c.round = i.round and c.member_id = m.id);
  if i.confirm_rule = 'one_other' or missing = 0 then update public.setup_items set status = case i.outcome when 'done' then 'completed' else 'not_required' end, completed_at = now() where id = i.id; end if;
  return null;
end $$;

-- An uploaded document cannot be moved from one item to another afterwards.
create function app.guard_setup_file() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.setup_id is distinct from old.setup_id then raise exception 'A document stays with the item it was uploaded for.'; end if;
    if new.archived_at is distinct from old.archived_at and exists (select 1 from public.setup_items where id = old.setup_id and status in ('review','completed','not_required')) then raise exception 'This document is evidence and stays on record.'; end if;
  end if; return new;
end $$;

-- Links, documents and confirmations are written to the history of the item they belong to.
create function app.audit_setup() returns trigger language plpgsql security definer set search_path = '' as $$
declare item uuid; c jsonb;
begin
  if tg_table_name = 'setup_dependencies' then
    item := case when tg_op = 'DELETE' then old.item_id else new.item_id end;
    select jsonb_build_object('waits_for', case when tg_op = 'DELETE' then jsonb_build_array(title, null) else jsonb_build_array(null, title) end) into c from public.setup_items where id = case when tg_op = 'DELETE' then old.depends_on else new.depends_on end;
  elsif tg_table_name = 'setup_confirmations' then item := new.item_id; c := jsonb_build_object('confirmation', jsonb_build_array(null, coalesce(nullif(trim(new.note),''), 'confirmed')));
  else if new.setup_id is null then return null; end if; item := new.setup_id; c := jsonb_build_object('document', jsonb_build_array(null, new.name)); end if;
  insert into public.audit_log(member_id, table_name, row_id, action, changes) values (app.me(), 'setup_items', item, 'update', c); return null;
end $$;

create trigger a_stamp before insert or update on public.setup_items for each row execute function app.stamp();
create trigger guard before insert or update on public.setup_items for each row execute function app.guard_setup();
create trigger z_audit after insert or update on public.setup_items for each row execute function app.audit();
create trigger guard before insert or delete on public.setup_dependencies for each row execute function app.guard_setup_dependency();
create trigger z_audit after insert or delete on public.setup_dependencies for each row execute function app.audit_setup();
create trigger guard before insert on public.setup_confirmations for each row execute function app.guard_setup_confirmation();
create trigger count_confirmations after insert on public.setup_confirmations for each row execute function app.count_setup_confirmations();
create trigger b_audit after insert on public.setup_confirmations for each row execute function app.audit_setup();
create trigger guard_setup before update on public.files for each row execute function app.guard_setup_file();
create trigger z_audit_setup after insert on public.files for each row execute function app.audit_setup();
create index on public.setup_items (status); create index on public.setup_items (area); create index on public.files (setup_id);
revoke all on function app.setup_open_deps(uuid), app.setup_has_evidence(public.setup_items), app.guard_setup(), app.guard_setup_dependency(), app.guard_setup_confirmation(), app.count_setup_confirmations(), app.guard_setup_file(), app.audit_setup() from public;
grant execute on function app.setup_open_deps(uuid), app.setup_has_evidence(public.setup_items) to authenticated;
