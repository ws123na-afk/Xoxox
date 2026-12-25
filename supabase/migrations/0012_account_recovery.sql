-- A lost authenticator app. One shareholder asks, a second one (neither the asker nor the person who lost it) agrees, and only then the
-- server removes that person's app, so they set up a new one at their next sign-in. A stolen password plus one owner is not enough.
create table public.mfa_resets (
  id uuid primary key default gen_random_uuid(), member_id uuid not null references public.members(id),
  requested_by uuid not null default app.me() references public.members(id), reason text not null check (length(trim(reason)) between 3 and 500),
  confirmed_by uuid references public.members(id), confirmed_at timestamptz, done_at timestamptz, created_at timestamptz not null default now()
);
create unique index mfa_resets_open on public.mfa_resets (member_id) where done_at is null;
alter table public.mfa_resets enable row level security;
revoke all on public.mfa_resets from anon, authenticated;
grant select, insert on public.mfa_resets to authenticated; grant update (confirmed_by) on public.mfa_resets to authenticated;
create policy read on public.mfa_resets for select to authenticated using (app.is_shareholder());
create policy add on public.mfa_resets for insert to authenticated with check (app.is_shareholder() and requested_by = app.me());
create policy confirm on public.mfa_resets for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder());

create function app.guard_mfa_reset() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.requested_by := app.me(); new.confirmed_by := null; new.confirmed_at := null; new.done_at := null; new.created_at := now();
    if new.member_id = new.requested_by then raise exception 'Ask another owner to reset your own app.'; end if;
    if not exists (select 1 from public.members where id = new.member_id and active) then raise exception 'That person has no active account.'; end if;
    return new;
  end if;
  if old.confirmed_by is not null then
    -- Only app.finish_mfa_reset gets here: members may update confirmed_by alone (see the grant), never done_at.
    if old.done_at is null and new.done_at is not null and new.confirmed_by = old.confirmed_by then new.id := old.id; new.member_id := old.member_id; new.requested_by := old.requested_by; new.reason := old.reason; new.confirmed_at := old.confirmed_at; new.created_at := old.created_at; return new; end if;
    raise exception 'This reset is already agreed.';
  end if;
  if new.confirmed_by is distinct from app.me() then raise exception 'You can only agree in your own name.'; end if;
  if app.me() in (old.requested_by, old.member_id) then raise exception 'A second owner, not the one who asked or the one who lost the app, has to agree.'; end if;
  new.id := old.id; new.member_id := old.member_id; new.requested_by := old.requested_by; new.reason := old.reason; new.created_at := old.created_at; new.confirmed_at := now(); new.done_at := null;
  return new;
end $$;
create trigger guard before insert or update on public.mfa_resets for each row execute function app.guard_mfa_reset();
create trigger z_audit after insert or update on public.mfa_resets for each row execute function app.audit();

/** Called by the server after it removed the app, as the agreeing owner. Returns the sign-in account whose app was removed. */
create function app.finish_mfa_reset(rid uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  update public.mfa_resets r set done_at = now() from public.members m where r.id = rid and m.id = r.member_id and r.confirmed_by = app.me() and r.done_at is null returning m.user_id into u;
  if u is null then raise exception 'This reset is not agreed by you.'; end if; return u;
end $$;
/** The sign-in account of an agreed reset that is not finished yet, for the agreeing owner only. */
create function app.mfa_reset_user(rid uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select m.user_id from public.mfa_resets r join public.members m on m.id = r.member_id where r.id = rid and r.confirmed_by = app.me() and r.done_at is null $$;
revoke all on function app.finish_mfa_reset(uuid), app.mfa_reset_user(uuid), app.guard_mfa_reset() from public;
grant execute on function app.finish_mfa_reset(uuid), app.mfa_reset_user(uuid) to authenticated;
