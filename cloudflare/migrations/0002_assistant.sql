-- What the AI helper has used. Never the question or the answer: only the time, a scrambled network address and the cost.
-- Cloudflare gives 10,000 free neurons a day, reset at 00:00 UTC. This stops at 8,000, so the helper cannot run past the free share on its own.
create table assistant_use (
  id text primary key, created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), ip_hash text not null,
  reserved integer not null check (reserved between 1 and 400), used integer check (used >= 0)
);
create index assistant_use_time on assistant_use (created_at);
-- The worst case is set aside before the model is called, so questions asked at the same moment cannot pass the limit together.
create trigger assistant_day before insert on assistant_use
when (select coalesce(sum(coalesce(used, reserved)), 0) from assistant_use where created_at >= strftime('%Y-%m-%dT00:00:00.000Z', 'now')) + new.reserved > 8000
begin select raise(abort, 'day'); end;
create trigger assistant_rate before insert on assistant_use
when (select count(*) from assistant_use where ip_hash = new.ip_hash and created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')) >= 20
begin select raise(abort, 'rate'); end;
create trigger assistant_once before update on assistant_use
when old.used is not null or new.id is not old.id or new.created_at is not old.created_at or new.ip_hash is not old.ip_hash or new.reserved is not old.reserved
begin select raise(abort, 'A finished call cannot change.'); end;
create trigger assistant_tidy after insert on assistant_use begin delete from assistant_use where created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 days'); end;
