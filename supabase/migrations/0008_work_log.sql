-- Staff daily work log. One log per person per day; a shareholder who did not write it reviews it.
-- This is the first table staff write to. They write only their own logs, and nothing else changes for them.
-- No money columns, so staff never see cost, price or margin through this module.
create table public.work_logs (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), created_by uuid references public.members(id), updated_at timestamptz not null default now(), archived_at timestamptz,
  member_id uuid not null default app.me() references public.members(id),
  log_date date not null default ((now() at time zone 'Asia/Dubai')::date),
  done text not null check (length(trim(done)) between 1 and 4000),
  summary text generated always as (left(done, 120)) stored,           -- the list shows this, so a long entry does not fill the table
  hours numeric(4,2) check (hours >= 0 and hours <= 24),
  blockers text check (length(blockers) <= 4000), tomorrow text check (length(tomorrow) <= 4000),
  task_id uuid references public.tasks(id),
  status text not null default 'draft' check (status in ('draft','submitted','reviewed','returned')),
  reviewed_by uuid references public.members(id), reviewed_at timestamptz, review_note text check (length(review_note) <= 4000),
  unique (member_id, log_date)
);
create index on public.work_logs (log_date desc); create index on public.work_logs (status);

alter table public.work_logs enable row level security;
revoke all on public.work_logs from anon, authenticated;
grant select, insert, update on public.work_logs to authenticated;   -- no delete: logs are kept
-- Staff see and write only their own logs. Shareholders see every log, and may update others' logs only to review them (the trigger decides what).
create policy read on public.work_logs for select to authenticated using (member_id = app.me() or app.is_shareholder());
create policy add on public.work_logs for insert to authenticated with check (app.is_member() and member_id = app.me());
create policy edit on public.work_logs for update to authenticated using (member_id = app.me() or app.is_shareholder()) with check (member_id = app.me() or app.is_shareholder());
create trigger a_stamp before insert or update on public.work_logs for each row execute function app.stamp();
create trigger z_audit after insert or update on public.work_logs for each row execute function app.audit();

-- Rules. OWNER DECISION: how many days back a log may be added or redated. 7 is a starting value, change it here in a new migration.
create function app.guard_work_log() returns trigger language plpgsql set search_path = '' as $$
declare
  max_back constant int := 7;
  today date := (now() at time zone 'Asia/Dubai')::date; me uuid := app.me();
  content_changed boolean;
begin
  if tg_op = 'INSERT' then
    if new.member_id is distinct from me then raise exception 'You can only write your own work log.'; end if;
    if new.status not in ('draft','submitted') then new.status := 'draft'; end if;
    new.reviewed_by := null; new.reviewed_at := null; new.review_note := null;
  else
    new.member_id := old.member_id;
    if current_user <> 'authenticated' then return new; end if;   -- maintenance by the database owner only
    content_changed := (new.log_date, new.done, new.hours, new.blockers, new.tomorrow, new.task_id, new.archived_at) is distinct from (old.log_date, old.done, old.hours, old.blockers, old.tomorrow, old.task_id, old.archived_at);
    if new.status is distinct from old.status and new.status in ('reviewed','returned') then
      if not app.is_shareholder() then raise exception 'Only a shareholder can review a work log.'; end if;
      if old.member_id = me then raise exception 'You wrote this log, so another shareholder has to review it.'; end if;
      if content_changed then raise exception 'A reviewer cannot change what the log says. Return it with a note instead.'; end if;
      if new.status = 'reviewed' and old.status <> 'submitted' then raise exception 'Only a submitted log can be marked as reviewed.'; end if;
      if new.status = 'returned' and old.status not in ('submitted','reviewed') then raise exception 'Only a submitted or reviewed log can be returned.'; end if;
      if new.status = 'returned' and (coalesce(trim(new.review_note),'') = '' or new.review_note is not distinct from old.review_note) then raise exception 'Say what needs to change when you return a log.'; end if;
      new.reviewed_by := me; new.reviewed_at := now();
      return new;
    end if;
    if old.status = 'reviewed' then raise exception 'This log has been reviewed and is locked. A shareholder can return it with a note to unlock it.'; end if;
    -- From here on, only the author acts: edit, submit, or take a submission back to draft.
    new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at; new.review_note := old.review_note;
    if (content_changed or new.status is distinct from old.status) and old.member_id is distinct from me then raise exception 'Only the person who wrote this log can change it.'; end if;
    if new.status is distinct from old.status then
      if new.status = 'submitted' and old.status not in ('draft','returned') then raise exception 'This log cannot be submitted from here.'; end if;
      if new.status = 'draft' and old.status <> 'submitted' then raise exception 'Only a submitted log can go back to draft.'; end if;
      if new.status = 'submitted' then new.reviewed_by := null; new.reviewed_at := null; end if;
    end if;
    if new.log_date is not distinct from old.log_date then return new; end if;
  end if;
  if new.log_date > today then raise exception 'A work log cannot be dated in the future.'; end if;
  if new.log_date < today - max_back then raise exception 'A work log can only be written for the last % days.', max_back; end if;
  if exists (select 1 from public.work_logs w where w.member_id = new.member_id and w.log_date = new.log_date and w.id <> new.id) then raise exception 'You already have a log for that day. Open it and add to it.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.work_logs for each row execute function app.guard_work_log();

-- Comments: work logs, and the tables later modules add, so this check need not change again.
alter table public.comments drop constraint comments_table_name_check;
alter table public.comments add constraint comments_table_name_check check (table_name in ('tasks','decisions','ledger','setup_items','work_logs','agreements','invoices','sales_orders'));
-- Who may read and write comments on a record. Money and agreements stay with shareholders; a work log's thread is its author's and the shareholders'.
-- A later module can widen its own table by replacing this function in its migration.
create function app.can_see_comment(t text, r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when not app.is_member() then false
    when app.is_shareholder() then true
    when t in ('ledger','invoices','agreements','sales_orders') then false
    when t = 'work_logs' then exists (select 1 from public.work_logs w where w.id = r and w.member_id = app.me())
    else true end
$$;
drop policy read on public.comments; create policy read on public.comments for select to authenticated using (app.can_see_comment(table_name, row_id));
drop policy own on public.comments; create policy own on public.comments for insert to authenticated with check (member_id = app.me() and app.can_see_comment(table_name, row_id));

revoke all on function app.guard_work_log() from public;
revoke all on function app.can_see_comment(text, uuid) from public; grant execute on function app.can_see_comment(text, uuid) to authenticated;
