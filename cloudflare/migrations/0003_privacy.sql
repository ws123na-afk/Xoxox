-- Privacy rules for website requests: which privacy notice was acknowledged, why a request must be kept, configurable retention,
-- and erasure of personal details with an audit trail. Requests are still never deleted (0001): personal details are erased in place,
-- so references, counts and any order history stay intact. Nothing here deletes or erases anything automatically.

-- The privacy notice version shown when the request was sent (src/content/legal.ts `current.id`). Set once by the form code, never changed.
alter table enquiries add column privacy_version text;
-- Why the request must be kept, so it cannot be erased: 'order' (it led to an order, invoices follow), 'dispute' (a claim or dispute is open),
-- 'legal' (another legal or tax duty). Null means nothing stops erasure once a person decides it.
alter table enquiries add column keep_reason text check (keep_reason in ('order', 'dispute', 'legal'));
alter table enquiries add column erased_at text;

-- Retention periods the owners set. days null means "no period set yet: keep until a person reviews it". Nothing reads this to delete;
-- it only fills the review list below.
create table privacy_settings (key text primary key, days integer check (days is null or days > 0), note text not null);
insert into privacy_settings (key, days, note) values
  ('request_without_order', null, 'Requests closed without an order. Owners decide the period (the legal review suggested 12 months).');

-- Every privacy action, written before the action itself. Never changed or deleted.
create table privacy_log (
  id integer primary key autoincrement, at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  enquiry_id text not null references enquiries(id),
  action text not null check (action in ('erase', 'keep', 'release', 'access', 'correct', 'object')),
  by text not null check (length(trim(by)) > 0), reason text not null check (length(trim(reason)) > 0)
);
create index privacy_log_enquiry on privacy_log (enquiry_id, action, at);
create trigger privacy_log_fixed before update on privacy_log begin select raise(abort, 'The privacy log cannot be changed.'); end;
create trigger privacy_log_keep before delete on privacy_log begin select raise(abort, 'The privacy log cannot be deleted.'); end;

-- The acknowledged notice version is part of the record of consent.
create trigger enquiries_privacy_version before update of privacy_version on enquiries
when old.privacy_version is not null and new.privacy_version is not old.privacy_version
begin select raise(abort, 'The acknowledged privacy version cannot change.'); end;

-- Setting or clearing a keep reason needs a log entry from the last minute, so every hold has a who and a why.
create trigger enquiries_keep_reason before update of keep_reason on enquiries
when new.keep_reason is not old.keep_reason
begin
  select raise(abort, 'An erased request cannot be held.') where old.erased_at is not null;
  select raise(abort, 'Log the reason first.') where not exists (select 1 from privacy_log where enquiry_id = old.id
    and action = case when new.keep_reason is null then 'release' else 'keep' end and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'));
end;

-- 0001 fixed the network hash for good. Erasure may blank it, nothing else may change it.
drop trigger enquiries_fixed;
create trigger enquiries_fixed before update of no, id, reference, created_at, ip_hash on enquiries
when old.reference is not null and (new.no is not old.no or new.id is not old.id or new.reference is not old.reference or new.created_at is not old.created_at
  or (new.ip_hash is not old.ip_hash and not (old.erased_at is null and new.erased_at is not null and new.ip_hash = 'erased')))
begin select raise(abort, 'The reference and origin of a request cannot change.'); end;

-- Erasure: only when nothing requires keeping the request, only after it was logged, and it must clear every personal field at once.
-- Make, model, part number, category and quantity stay: they describe the part, not the person. The VIN is erased because it can point to an owner.
create trigger enquiries_erase before update of erased_at on enquiries
when old.erased_at is null and new.erased_at is not null
begin
  select raise(abort, 'This request must be kept and cannot be erased.') where old.keep_reason is not null or new.keep_reason is not null;
  select raise(abort, 'Log the erasure first.') where not exists (select 1 from privacy_log where enquiry_id = old.id and action = 'erase'
    and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'));
  select raise(abort, 'Erase every personal field.') where new.name <> '[erased]' or new.email <> '[erased]' or new.ip_hash <> 'erased'
    or coalesce(new.company, new.phone, new.country, new.vin, new.message, new.internal_note) is not null;
end;
create trigger enquiries_erased_fixed before update on enquiries when old.erased_at is not null
begin select raise(abort, 'An erased request cannot change.'); end;
-- Original file names can hold personal details. The stored files themselves are removed from private storage by the code that erases.
create trigger enquiries_erase_files after update of erased_at on enquiries when old.erased_at is null and new.erased_at is not null
begin update files set name = '[erased]' where enquiry_id = new.id; end;
create trigger files_after_erase before insert on files when (select erased_at from enquiries where id = new.enquiry_id) is not null
begin select raise(abort, 'An erased request cannot take files.'); end;

-- Requests a person should review for erasure: closed or spam, past the period the owners set, not held, not yet erased. A list, never an action.
create view requests_due_for_review as
select e.id, e.reference, e.created_at, e.status from enquiries e join privacy_settings s on s.key = 'request_without_order'
where s.days is not null and e.erased_at is null and e.keep_reason is null and e.status in ('closed', 'spam')
  and e.created_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || s.days || ' days');
