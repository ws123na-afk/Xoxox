-- Privacy administration: legal holds with review and a second person to release them, settings that change only with a second
-- person's approval, processor approvals that gate copying requests elsewhere, and re-applying erasures after a backup restore.
-- D1 has no user accounts: who may call these is decided by the dashboard (owners only). The database makes sure every change has
-- named people, a reason and, where it matters, two different people.

-- Free text in records that can never be changed must not hold customer details.
create trigger privacy_log_no_details before insert on privacy_log
when new.reason like '%@%' or new.reason glob '*[0-9][0-9][0-9][0-9][0-9][0-9][0-9]*' or length(new.reason) > 300
begin select raise(abort, 'Keep customer details out of the reason: no email addresses or phone numbers, at most 300 characters.'); end;

-- Legal holds. While any hold on a request is active the request cannot be erased.
create table legal_holds (
  id integer primary key autoincrement,
  enquiry_id text not null references enquiries(id),
  kind text not null check (kind in ('order', 'contract', 'dispute', 'investigation', 'legal')),
  note text not null check (length(trim(note)) > 0 and length(note) <= 300 and note not like '%@%' and note not glob '*[0-9][0-9][0-9][0-9][0-9][0-9][0-9]*'),
  created_by text not null check (length(trim(created_by)) > 0),
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  review_by text not null,
  reviewed_at text, reviewed_by text,
  released_at text, released_by text, authorised_by text, release_reason text
);
create index legal_holds_enquiry on legal_holds (enquiry_id) where released_at is null;
create trigger legal_holds_new before insert on legal_holds
begin
  select raise(abort, 'An erased request cannot be held.') where (select erased_at from enquiries where id = new.enquiry_id) is not null;
  select raise(abort, 'Set a review date within the next 12 months.') where new.review_by <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    or new.review_by > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+366 days');
  select raise(abort, 'A new hold cannot start released.') where new.released_at is not null or new.reviewed_at is not null;
end;
create trigger legal_holds_apply after insert on legal_holds
begin
  insert into privacy_log (enquiry_id, action, by, reason) values (new.enquiry_id, 'keep', new.created_by, new.kind || ' hold ' || new.id);
  update enquiries set keep_reason = new.kind where id = new.enquiry_id and keep_reason is null;
end;
create trigger legal_holds_change before update on legal_holds
begin
  select raise(abort, 'A released hold cannot change.') where old.released_at is not null;
  select raise(abort, 'Who, what and why of a hold cannot change.') where new.enquiry_id is not old.enquiry_id or new.kind is not old.kind
    or new.note is not old.note or new.created_by is not old.created_by or new.created_at is not old.created_at;
  select raise(abort, 'A review needs a name and a new review date within 12 months.') where new.reviewed_at is not old.reviewed_at
    and (length(trim(coalesce(new.reviewed_by, ''))) = 0 or new.review_by <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      or new.review_by > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+366 days'));
  select raise(abort, 'The review date moves only with a recorded review.') where new.review_by is not old.review_by and new.reviewed_at is old.reviewed_at;
  select raise(abort, 'A release needs who releases, a different person who authorises it, and a reason.') where new.released_at is not null
    and (length(trim(coalesce(new.released_by, ''))) = 0 or length(trim(coalesce(new.authorised_by, ''))) = 0
      or lower(trim(new.released_by)) = lower(trim(new.authorised_by)) or length(trim(coalesce(new.release_reason, ''))) = 0
      or new.release_reason like '%@%' or new.release_reason glob '*[0-9][0-9][0-9][0-9][0-9][0-9][0-9]*');
end;
create trigger legal_holds_release after update of released_at on legal_holds when old.released_at is null and new.released_at is not null
begin
  insert into privacy_log (enquiry_id, action, by, reason) values (new.enquiry_id, 'release', new.released_by, 'hold ' || new.id || ' released, authorised by ' || new.authorised_by);
  update enquiries set keep_reason = null where id = new.enquiry_id
    and not exists (select 1 from legal_holds where enquiry_id = new.enquiry_id and released_at is null);
end;
create trigger legal_holds_keep before delete on legal_holds begin select raise(abort, 'A hold is released, never deleted.'); end;
create trigger enquiries_hold_active before update of keep_reason on enquiries
when new.keep_reason is null and exists (select 1 from legal_holds where enquiry_id = old.id and released_at is null)
begin select raise(abort, 'Release the active hold first.'); end;
create view holds_due_for_review as
select h.id, h.enquiry_id, e.reference, h.kind, h.review_by from legal_holds h join enquiries e on e.id = h.enquiry_id
where h.released_at is null and h.review_by < strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

-- Privacy settings change only through a proposal that a second person approves, and each proposal is used once.
create table settings_changes (
  id integer primary key autoincrement, at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  key text not null references privacy_settings(key), value integer,
  proposed_by text not null check (length(trim(proposed_by)) > 0), reason text not null check (length(trim(reason)) > 0 and length(reason) <= 300),
  approved_by text, approved_at text, applied_at text
);
create trigger settings_changes_rules before update on settings_changes
begin
  select raise(abort, 'Only the approval and its use can be recorded.') where new.key is not old.key or new.value is not old.value
    or new.proposed_by is not old.proposed_by or new.reason is not old.reason or new.at is not old.at
    or (old.approved_by is not null and new.approved_by is not old.approved_by) or (old.applied_at is not null and new.applied_at is not old.applied_at);
  select raise(abort, 'A different person must approve a settings change.') where new.approved_by is not null and old.approved_by is null
    and (length(trim(new.approved_by)) = 0 or lower(trim(new.approved_by)) = lower(trim(old.proposed_by)));
end;
create trigger settings_changes_keep before delete on settings_changes begin select raise(abort, 'Settings history cannot be deleted.'); end;
create trigger privacy_settings_approved before update of value on privacy_settings when new.value is not old.value
begin
  select raise(abort, 'A settings change needs an approved proposal.') where not exists (select 1 from settings_changes where key = new.key
    and value is new.value and approved_by is not null and applied_at is null and approved_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days'));
end;
create trigger privacy_settings_used after update of value on privacy_settings when new.value is not old.value
begin
  update settings_changes set applied_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = (select max(id) from settings_changes
    where key = new.key and value is new.value and approved_by is not null and applied_at is null);
end;

-- Processor approvals recorded by the owners (who approved, and a second owner). The newest row for a processor and item wins.
create table processor_approvals (
  id integer primary key autoincrement, at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  processor text not null check (processor in ('cloudflare', 'supabase', 'resend', 'vercel')),
  item text not null check (item in ('dpa', 'transfer_assessment')),
  status text not null check (status in ('approved', 'revoked')),
  document text not null check (length(trim(document)) > 0),
  approved_by text not null check (length(trim(approved_by)) > 0), second_by text not null check (length(trim(second_by)) > 0),
  check (lower(trim(approved_by)) <> lower(trim(second_by)))
);
create trigger processor_approvals_fixed before update on processor_approvals begin select raise(abort, 'Approvals cannot be changed; add a new row.'); end;
create trigger processor_approvals_keep before delete on processor_approvals begin select raise(abort, 'Approvals cannot be deleted.'); end;
create view processor_status as select p.processor, p.item, p.status, p.at, p.document from processor_approvals p
where p.id = (select max(id) from processor_approvals x where x.processor = p.processor and x.item = p.item);
-- Copying website requests to the dashboard database in India is allowed only when both are approved and not revoked.
create view request_copy_allowed as select
  (select count(*) from processor_status where processor = 'supabase' and status = 'approved' and item in ('dpa', 'transfer_assessment')) = 2 allowed;

-- After a backup restore: an erasure recorded in the ledger outside D1 is applied again with a 'reapply' log entry instead of fresh approvals.
drop trigger enquiries_erase;
create trigger enquiries_erase before update of erased_at on enquiries
when old.erased_at is null and new.erased_at is not null
begin
  select raise(abort, 'This request must be kept and cannot be erased.') where (old.keep_reason is not null or new.keep_reason is not null)
    and not exists (select 1 from privacy_log where enquiry_id = old.id and action = 'reapply' and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'));
  select raise(abort, 'Not enough approvals for this erasure.') where not exists (select 1 from privacy_log where enquiry_id = old.id and action = 'reapply'
      and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'))
    and (select count(distinct lower(trim(by))) from privacy_log where enquiry_id = old.id and action = 'erase'
      and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || (select coalesce(value, 7) from privacy_settings where key = 'erase_approval_days') || ' days'))
      < (select coalesce(value, 1) from privacy_settings where key = 'erase_approvals');
  select raise(abort, 'Erase every personal field.') where new.name <> '[erased]' or new.email <> '[erased]' or new.ip_hash <> 'erased'
    or coalesce(new.company, new.phone, new.country, new.vin, new.message, new.internal_note) is not null;
end;
-- A re-applied erasure clears the hold that the restore brought back; the erasure was approved after that hold was released.
drop trigger enquiries_keep_reason;
create trigger enquiries_keep_reason before update of keep_reason on enquiries
when new.keep_reason is not old.keep_reason
begin
  select raise(abort, 'An erased request cannot be held.') where old.erased_at is not null;
  select raise(abort, 'Log the reason first.') where not exists (select 1 from privacy_log where enquiry_id = old.id
    and action in (case when new.keep_reason is null then 'release' else 'keep' end, case when new.keep_reason is null then 'reapply' else 'keep' end)
    and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'));
end;
drop trigger enquiries_hold_active;
create trigger enquiries_hold_active before update of keep_reason on enquiries
when new.keep_reason is null and exists (select 1 from legal_holds where enquiry_id = old.id and released_at is null)
  and not exists (select 1 from privacy_log where enquiry_id = old.id and action = 'reapply' and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 minute'))
begin select raise(abort, 'Release the active hold first.'); end;

drop view erasures_unfinished;
create view erasures_unfinished as
select e.id, e.reference, e.erased_at,
  not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'ledger_recorded') ledger_pending,
  not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'files_removed') files_pending,
  not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'copies_removed') copies_pending
from enquiries e where e.erased_at is not null
  and (not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'ledger_recorded')
    or not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'files_removed')
    or not exists (select 1 from privacy_log l where l.enquiry_id = e.id and l.action = 'copies_removed'));
