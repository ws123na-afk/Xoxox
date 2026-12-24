-- Cloudflare D1 (SQLite). Public requests and the public catalogue. Rules live here, as they do in supabase/migrations.
create table enquiries (
  no integer primary key autoincrement, id text not null unique, reference text unique,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  kind text not null check (kind in ('parts','software','iot','brokerage','supplier','distributor','commerce','consulting','ai','design','electronics','general')),
  name text not null, email text not null, company text, phone text, country text, category text, make text, model text, part_number text, vin text, quantity text, message text,
  locale text not null default 'en' check (locale in ('en','ar')),
  status text not null default 'new' check (status in ('new','in_progress','quoted','closed','spam')),
  internal_note text, ip_hash text not null
);
create index enquiries_recent on enquiries (ip_hash, created_at);
create table files (
  id text primary key default (lower(hex(randomblob(16)))), created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name text not null, mime text not null check (mime in ('image/jpeg','image/png','image/webp','application/pdf')),
  size integer not null check (size > 0 and size <= 10485760), path text not null unique, enquiry_id text not null references enquiries(id)
);
create table products (
  id text primary key default (lower(hex(randomblob(16)))), name text not null, oem_number text not null, manufacturer text, grade text, fits text, spec text,
  published integer not null default 0 check (published in (0, 1))
);
create index products_oem on products (oem_number);

-- At most six requests an hour from one network.
create trigger enquiries_rate before insert on enquiries
when (select count(*) from enquiries where ip_hash = new.ip_hash and created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')) >= 6
begin select raise(abort, 'rate'); end;
-- The reference is always issued here, never taken from the caller.
create trigger enquiries_no_reference before insert on enquiries when new.reference is not null begin select raise(abort, 'The reference is issued by the database.'); end;
create trigger enquiries_reference after insert on enquiries begin
  update enquiries set reference = 'OMX-' || substr(strftime('%Y%m', 'now'), 3) || '-' || printf('%04d', new.no) || '-' || substr(hex(randomblob(2)), 1, 3) where no = new.no;
end;
create trigger enquiries_fixed before update of no, id, reference, created_at, ip_hash on enquiries
when old.reference is not null and (new.no is not old.no or new.id is not old.id or new.reference is not old.reference or new.created_at is not old.created_at or new.ip_hash is not old.ip_hash)
begin select raise(abort, 'The reference and origin of a request cannot change.'); end;
create trigger enquiries_keep before delete on enquiries begin select raise(abort, 'Requests are closed, never deleted.'); end;
