-- Website requests saved in Cloudflare D1 are copied here when a member opens the dashboard, so status, owner, notes and quotations
-- work as before. D1 is only read. A copy keeps the reference and time D1 issued; the person who opened the dashboard is not recorded as its author.
alter table public.enquiries add column source_id text unique, add column source_no bigint unique;
-- Members never type a request in; the public form (as the system) and the copy below are the only ways in.
revoke insert on public.enquiries from authenticated;

create or replace function app.guard_enquiry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    -- Only the system can insert (see the revoke above), so a row with a D1 id comes from app.import_enquiry and keeps the reference D1 issued.
    if new.source_id is not null and new.reference is not null then
      new.created_at := coalesce(nullif(current_setting('app.import_at', true), '')::timestamptz, now()); new.created_by := null;
    else
      new.reference := 'OMX-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('app.enquiry_no')::text, 4, '0') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 3));
    end if;
  else
    new.reference := old.reference; new.source_id := old.source_id; new.source_no := old.source_no;
  end if;
  return new;
end $$;

/** Copies one D1 request and its files. Repeating it changes nothing. Any active member may run it, because opening the list is what triggers it. */
create function app.import_enquiry(r jsonb, f jsonb default '[]'::jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare eid uuid; x jsonb;
begin
  if not app.is_member() then raise exception 'Your account is not allowed to do that.' using errcode = '42501'; end if;
  if coalesce(r->>'id', '') = '' or coalesce(r->>'reference', '') = '' or coalesce(r->>'no', '') !~ '^[0-9]{1,18}$' then raise exception 'That request is incomplete.'; end if;
  -- The copy is trusted only as far as it looks like a website request: a date that is not in the future, and file keys the site itself makes.
  if (r->>'created_at') is not null and (r->>'created_at')::timestamptz > now() + interval '5 minutes' then raise exception 'That request is dated in the future.'; end if;
  select id into eid from public.enquiries where source_id = r->>'id'; if eid is not null then return eid; end if;
  perform set_config('app.import_at', coalesce(r->>'created_at', ''), true);
  insert into public.enquiries (source_id, source_no, reference, kind, name, email, company, phone, country, category, make, model, part_number, vin, quantity, message, locale)
  values (r->>'id', (r->>'no')::bigint, r->>'reference', r->>'kind', r->>'name', r->>'email', r->>'company', r->>'phone', r->>'country', r->>'category', r->>'make', r->>'model', r->>'part_number', r->>'vin', r->>'quantity', r->>'message', coalesce(r->>'locale', 'en'))
  returning id into eid;
  for x in select * from jsonb_array_elements(f) where value->>'path' ~ '^[0-9a-f-]{36}$' and coalesce(value->>'size', '') ~ '^[0-9]{1,8}$' and (value->>'size')::int between 1 and 10485760 and coalesce(value->>'mime', '') <> '' loop
    insert into public.files (name, mime, size, path, folder, enquiry_id) values (left(x->>'name', 160), x->>'mime', (x->>'size')::int, x->>'path', 'enquiry', eid) on conflict do nothing;
  end loop;
  perform set_config('app.import_at', '', true);
  return eid;
end $$;
/** The newest D1 request already copied, so the next read asks D1 only for newer ones. */
create function app.imported_upto() returns bigint language sql stable security definer set search_path = '' as $$ select coalesce(max(source_no), 0) from public.enquiries where app.is_member() $$;
revoke all on function app.import_enquiry(jsonb, jsonb), app.imported_upto() from public;
grant execute on function app.import_enquiry(jsonb, jsonb), app.imported_upto() to authenticated;
