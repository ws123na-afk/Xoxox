-- Privacy rules for the dashboard's copy of website requests, matching the D1 rules (cloudflare/migrations/0004_privacy.sql):
-- the privacy notice version is kept as sent, holds say why a request must be kept, erasure needs enough different shareholders
-- and clears every personal field at once, and the privacy log and consents are append-only. Requests are never deleted.
-- Nothing here erases anything on its own: people approve, a person erases, and the server re-applies erasures already done in D1.

alter table public.enquiries add column privacy_version text, add column erased_at timestamptz, add column last_contact_at timestamptz,
  add column keep_reason text check (keep_reason in ('order','contract','dispute','investigation','legal')),
  add column privacy_imported_at timestamptz, -- set by app.import_privacy, so a copy cut off before that step is finished later
  add column privacy_missing_at timestamptz; -- its website record was not found when finishing it; looked for again after a day
-- Shareholders edit only the working fields. Personal details come from the website and change only by erasure.
revoke update on public.enquiries from authenticated;
grant update (status, owner, internal_note, archived_at) on public.enquiries to authenticated;

-- Reasons and notes in the privacy records say why, never who: no email addresses or long numbers (phones, IDs, accounts).
create function app.clean_reason(t text) returns boolean language sql immutable set search_path = '' as $$
  select t is not null and length(trim(t)) between 3 and 300 and t !~ '[@＠]' and translate(t, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789') !~ '[0-9][0-9 ./-]{6,}[0-9]' $$;

create table public.privacy_settings (
  key text primary key, value int check (value is null or value > 0), unit text not null check (unit in ('days','people')), note text not null,
  proposed_value int check (proposed_value is null or proposed_value > 0), proposed_clear boolean not null default false, proposed_by uuid references public.members(id), proposed_at timestamptz,
  proposed_reason text check (proposed_reason is null or app.clean_reason(proposed_reason)), proposed_source_id bigint,
  updated_by uuid references public.members(id), updated_at timestamptz
);
insert into public.privacy_settings (key, value, unit, note) values
  ('request_without_order', 365, 'days', 'Requests closed without an order are listed for review this long after the last meaningful interaction. Proposed: 12 months.'),
  ('erase_approvals', 2, 'people', 'Different shareholders who must approve an erasure. Proposed: two.'),
  ('erase_approval_days', 7, 'days', 'Approvals older than this no longer count, so a stale approval cannot be used later.');

create table public.privacy_log (
  id bigint generated always as identity primary key, at timestamptz not null default now(), enquiry_id uuid not null references public.enquiries(id),
  action text not null check (action in ('erase','erased','keep','release','review','access','correct','object','copies_removed')),
  member_id uuid references public.members(id), reason text not null check (app.clean_reason(reason))
);
create index on public.privacy_log (enquiry_id, action, at);

create table public.consents (
  id bigint generated always as identity primary key, at timestamptz not null default now(), enquiry_id uuid not null references public.enquiries(id),
  source_id text unique, purpose text not null check (purpose in ('marketing')), given boolean not null, notice_version text not null,
  source text not null check (source in ('form','email','phone','whatsapp'))
);

create table public.holds (
  id uuid primary key default gen_random_uuid(), enquiry_id uuid not null references public.enquiries(id),
  kind text not null check (kind in ('order','contract','dispute','investigation','legal')), note text not null check (app.clean_reason(note)),
  review_by date not null, created_by uuid references public.members(id), created_at timestamptz not null default now(),
  reviewed_by uuid references public.members(id), reviewed_at timestamptz,
  release_asked_by uuid references public.members(id), release_reason text check (release_reason is null or app.clean_reason(release_reason)), release_asked_at timestamptz,
  released_by uuid references public.members(id), released_at timestamptz,
  source_hold_id bigint unique -- the same hold in D1, for a request that came from the website
);
create index on public.holds (enquiry_id) where released_at is null;

-- Owners only. All writes go through the functions below, so there are no insert or update grants.
do $$ declare t text; begin
  foreach t in array array['privacy_settings','privacy_log','consents','holds'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy read on public.%I for select to authenticated using (app.is_shareholder())', t);
  end loop;
end $$;
create function app.append_only() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'This record cannot be changed or deleted. Add a new one.'; end $$;
create trigger fixed before update or delete on public.privacy_log for each row execute function app.append_only();
create trigger fixed before update or delete on public.consents for each row execute function app.append_only();
create trigger fixed before delete on public.holds for each row execute function app.append_only();
create trigger fixed before delete on public.privacy_settings for each row execute function app.append_only();

-- The current consent per request and purpose.
create view public.consents_current with (security_invoker = true) as
  select distinct on (enquiry_id, purpose) enquiry_id, purpose, given, at, notice_version from public.consents order by enquiry_id, purpose, id desc;

-- Direct edits to a request: the notice version never changes, an erased request never changes, and a status change counts as contact.
create function app.guard_enquiry_privacy() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then return new; end if; -- the rules below and the import
  if old.erased_at is not null then raise exception 'This request has been erased and cannot change.'; end if;
  if new.status is distinct from old.status then new.last_contact_at := now(); end if;
  return new;
end $$;
create trigger guard_privacy before update on public.enquiries for each row execute function app.guard_enquiry_privacy();

-- Files still cannot be swapped or renamed (0005), except that erasing a request blanks its original file names.
create or replace function app.guard_setup_file() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.setup_id is distinct from old.setup_id then raise exception 'A document stays with the item it was uploaded for.'; end if;
  if new.name = '[erased]' and new.name is distinct from old.name and (new.mime, new.size, new.path, new.enquiry_id) is not distinct from (old.mime, old.size, old.path, old.enquiry_id)
    and exists (select 1 from public.enquiries where id = old.enquiry_id and erased_at is not null) then return new; end if;
  if (new.name, new.mime, new.size, new.path, new.enquiry_id) is distinct from (old.name, old.mime, old.size, old.path, old.enquiry_id) then raise exception 'A document cannot be changed after it is uploaded. Upload the new version as well.'; end if;
  if new.archived_at is distinct from old.archived_at and exists (select 1 from public.setup_items where id = old.setup_id and status in ('review','completed','not_required')) then raise exception 'This document is evidence and stays on record.'; end if;
  return new;
end $$;

-- Why a request must be kept: an open hold, or an accepted quotation made from it (an order follows, and invoices must be kept).
create function app.refresh_keep(eid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  select kind into k from public.holds where enquiry_id = eid and released_at is null order by created_at limit 1;
  if k is null and exists (select 1 from public.quotations where enquiry_id = eid and status = 'accepted') then k := 'order'; end if;
  update public.enquiries set keep_reason = k where id = eid and erased_at is null and keep_reason is distinct from k;
end $$;
create function app.after_quotation_privacy() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.enquiry_id is not null then
    if tg_op = 'INSERT' or new.status is distinct from old.status then update public.enquiries set last_contact_at = now() where id = new.enquiry_id and erased_at is null; end if;
    perform app.refresh_keep(new.enquiry_id);
  end if;
  return null;
end $$;
create trigger privacy after insert or update on public.quotations for each row execute function app.after_quotation_privacy();

create function app.need_shareholder() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not app.is_shareholder() then raise exception 'Your account is not allowed to do that.' using errcode = '42501'; end if; end $$;
create function app.live_request(eid uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.enquiries where id = eid) then raise exception 'No such request.'; end if;
  if exists (select 1 from public.enquiries where id = eid and erased_at is not null) then raise exception 'This request has already been erased.'; end if;
end $$;

-- Holds. Any shareholder can place one. Releasing it takes two: one asks with a reason, a different shareholder releases.
create function app.hold_request(eid uuid, k text, note text, review date) returns uuid language plpgsql security definer set search_path = '' as $$
declare hid uuid;
begin
  perform app.need_shareholder(); perform app.live_request(eid);
  if review is null or review <= app.today() or review > app.today() + 366 then raise exception 'Choose a review date within the next 12 months.'; end if;
  insert into public.privacy_log (enquiry_id, action, member_id, reason) values (eid, 'keep', app.me(), k || ': ' || note);
  insert into public.holds (enquiry_id, kind, note, review_by, created_by) values (eid, k, note, review, app.me()) returning id into hid;
  perform app.refresh_keep(eid); return hid;
end $$;
create function app.review_hold(hid uuid, note text, next_review date) returns void language plpgsql security definer set search_path = '' as $$
declare h public.holds;
begin
  perform app.need_shareholder(); select * into h from public.holds where id = hid for update;
  if h.id is null or h.released_at is not null then raise exception 'This hold is not open.'; end if;
  if next_review is null or next_review <= app.today() or next_review > app.today() + 366 then raise exception 'Choose the next review date within the next 12 months.'; end if;
  insert into public.privacy_log (enquiry_id, action, member_id, reason) values (h.enquiry_id, 'review', app.me(), note);
  update public.holds set reviewed_by = app.me(), reviewed_at = now(), review_by = next_review where id = hid;
end $$;
create function app.ask_release(hid uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare h public.holds;
begin
  perform app.need_shareholder(); select * into h from public.holds where id = hid for update;
  if h.id is null or h.released_at is not null then raise exception 'This hold is not open.'; end if;
  if not app.clean_reason(reason) then raise exception 'Say why, in 3 to 300 characters, without email addresses or long numbers.'; end if;
  update public.holds set release_asked_by = app.me(), release_reason = reason, release_asked_at = now() where id = hid;
end $$;
create function app.release_hold(hid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h public.holds;
begin
  perform app.need_shareholder(); select * into h from public.holds where id = hid for update;
  if h.id is null or h.released_at is not null then raise exception 'This hold is not open.'; end if;
  if h.release_asked_by is null then raise exception 'Ask for the release with a reason first.'; end if;
  if h.release_asked_by = app.me() then raise exception 'A second shareholder, not the one who asked, has to release the hold.'; end if;
  insert into public.privacy_log (enquiry_id, action, member_id, reason) values (h.enquiry_id, 'release', app.me(), h.kind || ': ' || h.release_reason);
  update public.holds set released_by = app.me(), released_at = now() where id = hid;
  perform app.refresh_keep(h.enquiry_id);
end $$;

-- Settings: one shareholder proposes, a different one confirms. Each change is in the audit log.
create function app.propose_privacy_setting(k text, v int, clear boolean, reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_shareholder();
  if not app.clean_reason(reason) then raise exception 'Say why, in 3 to 300 characters, without email addresses or long numbers.'; end if;
  if k = 'erase_approvals' and (clear or v is null or v < 1) then raise exception 'At least one approval is always needed.'; end if;
  if not clear and v is null then raise exception 'Enter the new value.'; end if;
  update public.privacy_settings set proposed_value = case when clear then null else v end, proposed_clear = clear, proposed_by = app.me(), proposed_at = now(), proposed_reason = reason, proposed_source_id = null where key = k;
  if not found then raise exception 'Unknown setting.'; end if;
end $$;
create function app.confirm_privacy_setting(k text, seen timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare s public.privacy_settings;
begin
  perform app.need_shareholder(); select * into s from public.privacy_settings where key = k for update;
  if s.key is null or s.proposed_by is null then raise exception 'Nothing is waiting to be confirmed for this setting.'; end if;
  if s.proposed_by = app.me() then raise exception 'A second shareholder, not the one who proposed it, has to confirm the change.'; end if;
  if seen is null or s.proposed_at is distinct from seen then raise exception 'The proposal changed after you opened the page. Check it again before confirming.'; end if;
  insert into public.audit_log (member_id, table_name, action, changes) values (app.me(), 'privacy_settings', 'update',
    jsonb_build_object(k, jsonb_build_array(s.value, case when s.proposed_clear then null else s.proposed_value end), 'proposed_by', s.proposed_by));
  update public.privacy_settings set value = case when s.proposed_clear then null else s.proposed_value end, proposed_value = null, proposed_clear = false, proposed_by = null, proposed_at = null, proposed_reason = null, proposed_source_id = null,
    updated_by = app.me(), updated_at = now() where key = k;
end $$;

-- Erasure. Each shareholder approves once with a reason. When enough different shareholders approved within the window, any
-- shareholder erases: every personal field at once, the original file names, and the personal values in the change history.
create function app.approve_erasure(eid uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_shareholder(); perform app.live_request(eid);
  if exists (select 1 from public.enquiries where id = eid and keep_reason is not null) then raise exception 'This request must be kept and cannot be erased.'; end if;
  insert into public.privacy_log (enquiry_id, action, member_id, reason) values (eid, 'erase', app.me(), reason);
end $$;
create function app.erasure_approvals(eid uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(distinct member_id)::int from public.privacy_log where enquiry_id = eid and action = 'erase'
    and at > now() - make_interval(days => (select coalesce(value, 7) from public.privacy_settings where key = 'erase_approval_days')) $$;

-- Blanks one request. Called only by the two functions after it.
create function app.blank_request(eid uuid, why text, who uuid) returns void language plpgsql security definer set search_path = '' as $$
declare personal text[] := array['name','email','company','phone','country','vin','message','internal_note','ip_hash']; fids uuid[];
begin
  update public.enquiries set name = '[erased]', email = '[erased]', company = null, phone = null, country = null, vin = null, message = null, internal_note = null, keep_reason = null,
    ip_hash = case when ip_hash is null then null else 'erased' end, erased_at = now() where id = eid and erased_at is null;
  -- Any open hold ends with the erasure (an erasure re-applied after a restore was approved after its holds were released).
  update public.holds set released_at = now(), released_by = who, release_reason = coalesce(release_reason, 'ended by the erasure') where enquiry_id = eid and released_at is null;
  select array_agg(id) into fids from public.files where enquiry_id = eid;
  update public.files set name = '[erased]' where enquiry_id = eid;
  -- The change history keeps what changed and when, without the personal values.
  update public.audit_log a set changes = (select jsonb_object_agg(k, case when k = any(personal) then '"[erased]"'::jsonb else v end) from jsonb_each(a.changes) e(k, v))
    where a.table_name = 'enquiries' and a.row_id = eid and a.changes ?| personal;
  update public.audit_log a set changes = (select jsonb_object_agg(k, case when k = 'name' then '"[erased]"'::jsonb else v end) from jsonb_each(a.changes) e(k, v))
    where a.table_name = 'files' and a.row_id = any(coalesce(fids, '{}')) and a.changes ? 'name';
  insert into public.privacy_log (enquiry_id, action, member_id, reason) values (eid, 'erased', who, why);
end $$;
create function app.erase_request(eid uuid) returns void language plpgsql security definer set search_path = '' as $$
declare need int;
begin
  perform app.need_shareholder(); perform app.live_request(eid);
  perform 1 from public.enquiries where id = eid for update;
  if exists (select 1 from public.enquiries where id = eid and keep_reason is not null) then raise exception 'This request must be kept and cannot be erased.'; end if;
  select coalesce(value, 1) into need from public.privacy_settings where key = 'erase_approvals';
  if app.erasure_approvals(eid) < need then raise exception 'Not enough approvals for this erasure: % of % recent ones from different shareholders.', app.erasure_approvals(eid), need; end if;
  perform app.blank_request(eid, 'personal details erased after approval', app.me());
end $$;
-- Re-applies erasures already done in D1 or recorded in the erasure ledger, for example after this database is restored from a backup.
-- Server only: not granted to signed-in users, so nobody can erase through it without the approvals.
-- Website requests known to be erased. A copy made from an older read of the website record is blanked as it is inserted, so two
-- page loads at once (one copying a request, the other applying its erasure and reading) cannot leave erased details in the copy:
-- applying erasures and inserting copies take the same lock, and whichever runs second sees what the first did.
create table app.erased_sources (source_id text primary key, at timestamptz not null default now());
revoke all on app.erased_sources from public;
create function app.copy_of_erased() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.source_id is null then return new; end if;
  perform pg_advisory_xact_lock(7313130013);
  if exists (select 1 from app.erased_sources where source_id = new.source_id) then
    new.name := '[erased]'; new.email := '[erased]'; new.company := null; new.phone := null; new.country := null; new.vin := null; new.message := null;
    new.internal_note := null; new.keep_reason := null; new.ip_hash := case when new.ip_hash is null then null else 'erased' end; new.erased_at := now();
  end if;
  return new;
end $$;
create trigger a_copy_of_erased before insert on public.enquiries for each row execute function app.copy_of_erased();
create function app.file_of_erased() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.enquiries where id = new.enquiry_id and erased_at is not null) then new.name := '[erased]'; end if;
  return new;
end $$;
create trigger a_file_of_erased before insert on public.files for each row execute function app.file_of_erased();
revoke all on function app.copy_of_erased(), app.file_of_erased() from public;

create function app.apply_erasures(source_ids text[]) returns int language plpgsql security definer set search_path = '' as $$
declare eid uuid; n int := 0;
begin
  perform pg_advisory_xact_lock(7313130013); -- see app.copy_of_erased
  insert into app.erased_sources (source_id) select distinct unnest(source_ids) on conflict do nothing;
  for eid in select id from public.enquiries where (source_id = any(source_ids) or id::text = any(source_ids)) and erased_at is null for update loop
    perform app.blank_request(eid, 'erasure re-applied from the website record', null); n := n + 1;
  end loop; return n;
end $$;

-- The import keeps the notice version and the consents, and copies an already erased request as erased.
-- Server only, like app.apply_erasures: a signed-in user could otherwise erase a request without approvals or invent consents.
create function app.import_privacy(eid uuid, r jsonb, c jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare x jsonb;
begin
  if not exists (select 1 from public.enquiries where id = eid and source_id = r->>'id') then raise exception 'That request does not match.'; end if;
  update public.enquiries set privacy_version = coalesce(privacy_version, r->>'privacy_version'), privacy_imported_at = now() where id = eid;
  for x in select * from jsonb_array_elements(coalesce(c, '[]'::jsonb)) loop
    insert into public.consents (enquiry_id, source_id, purpose, given, notice_version, source, at)
    values (eid, x->>'id', x->>'purpose', (x->>'given')::int = 1, x->>'notice_version', x->>'source', coalesce((x->>'at')::timestamptz, now())) on conflict (source_id) do nothing;
  end loop;
  if (r->>'erased_at') is not null then perform app.blank_request(eid, 'copied from the website already erased', null) from public.enquiries where id = eid and erased_at is null; end if;
end $$;

-- Links between a dashboard record and the same record in D1, set once by the server action that made both.
create function app.link_hold(hid uuid, sid bigint) returns void language plpgsql security definer set search_path = '' as $$
begin perform app.need_shareholder(); update public.holds set source_hold_id = sid where id = hid and source_hold_id is null; end $$;
create function app.link_setting(k text, sid bigint) returns void language plpgsql security definer set search_path = '' as $$
begin perform app.need_shareholder(); update public.privacy_settings set proposed_source_id = sid where key = k and proposed_by = app.me() and proposed_source_id is null; end $$;

-- Two-person steps on website records in D1 that D1 cannot hold open by itself: releasing a hold and recording a processor approval.
-- One shareholder asks, a different one carries it out; the server action then writes to D1 with both names.
create table public.privacy_asks (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('release_hold','processor')),
  target text not null check (target ~ '^([0-9]{1,18}|(cloudflare|supabase|resend|vercel):(dpa|transfer_assessment):(approved|revoked))$'),
  document text check (document is null or app.clean_reason(document)), reason text not null check (app.clean_reason(reason)),
  asked_by uuid not null references public.members(id), asked_at timestamptz not null default now(),
  done_by uuid references public.members(id), done_at timestamptz, cancelled_at timestamptz
);
create function app.ask_d1(k text, t text, doc text, why text) returns uuid language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  perform app.need_shareholder();
  if k = 'processor' and doc is null then raise exception 'Name the signed document or the assessment.'; end if;
  if exists (select 1 from public.privacy_asks where kind = k and target = t and done_at is null and cancelled_at is null) then raise exception 'This is already waiting for a second shareholder.'; end if;
  insert into public.privacy_asks (kind, target, document, reason, asked_by) values (k, t, doc, why, app.me()) returning id into aid; return aid;
end $$;
create function app.take_d1(aid uuid) returns public.privacy_asks language plpgsql security definer set search_path = '' as $$
declare a public.privacy_asks;
begin
  perform app.need_shareholder(); select * into a from public.privacy_asks where id = aid for update;
  if a.id is null or a.done_at is not null or a.cancelled_at is not null then raise exception 'This is not waiting any more.'; end if;
  if a.asked_by = app.me() then raise exception 'A second shareholder, not the one who asked, has to do this.'; end if;
  update public.privacy_asks set done_by = app.me(), done_at = now() where id = aid returning * into a; return a;
end $$;
create function app.cancel_d1(aid uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform app.need_shareholder(); update public.privacy_asks set cancelled_at = now() where id = aid and asked_by = app.me() and done_at is null and cancelled_at is null; end $$;

-- Requests from people about their data, and incidents. Short descriptions only: no customer details, as in the privacy log.
create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('access','correct','erase','object','withdraw','other')),
  received_on date not null, due_on date not null, reference text check (reference is null or reference ~ '^OMX-[0-9A-Z-]{4,30}$'),
  note text not null check (app.clean_reason(note)), created_by uuid references public.members(id), created_at timestamptz not null default now(),
  closed_on date, outcome text check (outcome is null or app.clean_reason(outcome)), closed_by uuid references public.members(id)
);
create table public.privacy_incidents (
  id uuid primary key default gen_random_uuid(), found_at timestamptz not null, summary text not null check (app.clean_reason(summary)),
  people_affected text not null check (people_affected in ('none','few','many','unknown')),
  created_by uuid references public.members(id), created_at timestamptz not null default now(),
  decision text check (decision is null or app.clean_reason(decision)), notified boolean, closed_at timestamptz, closed_by uuid references public.members(id)
);
create function app.add_privacy_request(k text, received date, ref text, why text) returns uuid language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  perform app.need_shareholder();
  if received is null or received > app.today() then raise exception 'Enter the day it was received, not a future date.'; end if;
  insert into public.privacy_requests (kind, received_on, due_on, reference, note, created_by) values (k, received, received + 30, nullif(upper(trim(ref)), ''), why, app.me()) returning id into rid; return rid;
end $$;
create function app.close_privacy_request(rid uuid, result text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_shareholder();
  update public.privacy_requests set closed_on = app.today(), outcome = result, closed_by = app.me() where id = rid and closed_on is null;
  if not found then raise exception 'This request is not open.'; end if;
end $$;
create function app.add_incident(found_on timestamptz, what text, affected text) returns uuid language plpgsql security definer set search_path = '' as $$
declare iid uuid;
begin
  perform app.need_shareholder(); if found_on is null or found_on > now() then raise exception 'Enter when it was found, not a future time.'; end if;
  insert into public.privacy_incidents (found_at, summary, people_affected, created_by) values (found_on, what, affected, app.me()) returning id into iid; return iid;
end $$;
create function app.close_incident(iid uuid, why text, told boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_shareholder(); if told is null then raise exception 'Say whether anyone was notified.'; end if;
  update public.privacy_incidents set decision = why, notified = told, closed_at = now(), closed_by = app.me() where id = iid and closed_at is null;
  if not found then raise exception 'This incident is not open.'; end if;
end $$;
do $$ declare t text; begin
  foreach t in array array['privacy_asks','privacy_requests','privacy_incidents'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy read on public.%I for select to authenticated using (app.is_shareholder())', t);
    execute format('create trigger fixed before delete on public.%I for each row execute function app.append_only()', t);
  end loop;
end $$;

-- Lists for the compliance page. Owners only, through the row rules above and on enquiries.
create view public.requests_due_for_review with (security_invoker = true) as
  select e.id, e.reference, e.created_at, coalesce(e.last_contact_at, e.created_at) last_contact_at, e.status
  from public.enquiries e join public.privacy_settings s on s.key = 'request_without_order'
  where app.is_shareholder() and s.value is not null and e.erased_at is null and e.keep_reason is null and e.status in ('closed','spam')
    and coalesce(e.last_contact_at, e.created_at) < now() - make_interval(days => s.value);
create view public.holds_open with (security_invoker = true) as
  select h.*, e.reference, h.review_by <= app.today() as review_due from public.holds h join public.enquiries e on e.id = h.enquiry_id where h.released_at is null;

revoke all on function app.hold_request(uuid, text, text, date), app.review_hold(uuid, text, date), app.ask_release(uuid, text), app.release_hold(uuid),
  app.propose_privacy_setting(text, int, boolean, text), app.confirm_privacy_setting(text, timestamptz), app.approve_erasure(uuid, text), app.erasure_approvals(uuid), app.erase_request(uuid),
  app.import_privacy(uuid, jsonb, jsonb), app.apply_erasures(text[]), app.blank_request(uuid, text, uuid), app.refresh_keep(uuid), app.need_shareholder(), app.live_request(uuid),
  app.link_hold(uuid, bigint), app.link_setting(text, bigint), app.ask_d1(text, text, text, text), app.take_d1(uuid), app.cancel_d1(uuid),
  app.add_privacy_request(text, date, text, text), app.close_privacy_request(uuid, text), app.add_incident(timestamptz, text, text), app.close_incident(uuid, text, boolean) from public;
grant execute on function app.hold_request(uuid, text, text, date), app.review_hold(uuid, text, date), app.ask_release(uuid, text), app.release_hold(uuid),
  app.propose_privacy_setting(text, int, boolean, text), app.confirm_privacy_setting(text, timestamptz), app.approve_erasure(uuid, text), app.erase_request(uuid),
  app.need_shareholder(), app.live_request(uuid), app.link_hold(uuid, bigint), app.link_setting(text, bigint), app.ask_d1(text, text, text, text), app.take_d1(uuid), app.cancel_d1(uuid),
  app.add_privacy_request(text, date, text, text), app.close_privacy_request(uuid, text), app.add_incident(timestamptz, text, text), app.close_incident(uuid, text, boolean) to authenticated;
grant select on public.consents_current, public.requests_due_for_review, public.holds_open to authenticated;
