-- One request per press of Send. The form sends the same key again when a visitor retries after a dropped connection,
-- so the retry finds the first request instead of saving a second copy. Old rows and callers without a key are unaffected.
alter table enquiries add column submit_key text check (submit_key is null or length(submit_key) between 16 and 64);
create unique index enquiries_submit_key on enquiries (submit_key) where submit_key is not null;
create trigger enquiries_key_fixed before update of submit_key on enquiries when old.submit_key is not new.submit_key
begin select raise(abort, 'The request key cannot change.'); end;
