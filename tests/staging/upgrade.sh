#!/bin/zsh
# Migration 0013 over a database that already holds data, and the previous app version (bcacc56) on the new schema.
# Needs the staging Postgres from setup.sh. Uses its own database, dropped at the end. Prints PASS or FAIL per check.
set -e; export LC_ALL=C LANG=C
H=${0:A:h}; R=${H:h:h}; S=${OMNEX_STAGING_DIR:-${TMPDIR:-/tmp}/omnex-staging}; U=00000000-0000-4000-8000-00000000000a; fails=0
P() { psql -h $S -p 55432 -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
is() { if [[ "$2" == "$3" ]]; then print "PASS [upgrade] $1 | $3"; else print "FAIL [upgrade] $1 | expected $2 | observed $3"; fails=$((fails+1)); fi; }
P -d postgres -c "drop database if exists omnex_up" -c "create database omnex_up"
grep -vi "^create role" $R/supabase/local/00_supabase_shim.sql > $S/shim-noroles.sql # roles belong to the cluster, made by setup.sh
for f in $S/shim-noroles.sql $R/supabase/migrations/00{01,02,03,04,05,06,07,08,09,10,11,12}_*.sql; do P -d omnex_up --single-transaction -f $f >/dev/null; done
member() { print "begin; set local role authenticated; select set_config('request.jwt.claim.sub', '$U', true) is null;"; }
P -d omnex_up -A -t >/dev/null <<SQL
insert into auth.users values ('$U', 'a@staging.test'); update members set user_id = '$U' where seat = 'A';
$(member) select app.import_enquiry('{"id":"d1-old-1","no":1,"reference":"OMX-2612-0001-AAA","kind":"parts","name":"Old Person","email":"old@example.com","created_at":"2026-12-01T10:00:00Z"}'::jsonb, '[]'::jsonb); commit;
SQL
P -d omnex_up --single-transaction -f $R/supabase/migrations/0013_request_privacy.sql >/dev/null
q() { P -d omnex_up -A -t -c "$1" | tail -1; }
is "0013 keeps the copied request" "Old Person|true|true" "$(q "select name || '|' || (privacy_imported_at is null) || '|' || (erased_at is null) from enquiries where source_id = 'd1-old-1'")"
is "0013 seeds the settings" "erase_approval_days=7, erase_approvals=2, request_without_order=365" "$(q "select string_agg(key || '=' || value, ', ' order by key) from privacy_settings")"
old() { P -d omnex_up -A -t 2>&1 <<SQL | tail -1
$(member) $1; commit;
SQL
}
is "previous version: edit form (owner, note)" "ok" "$(old "update public.enquiries set owner='A', internal_note='called back' where source_id='d1-old-1' returning 'ok'")"
is "previous version: status button" "ok" "$(old "update public.enquiries set status='in_progress' where source_id='d1-old-1' returning 'ok'")"
is "previous version: archive button" "ok" "$(old "update public.enquiries set archived_at=now() where source_id='d1-old-1' returning 'ok'")"
is "previous version: request copy" "t" "$(old "select app.import_enquiry('{\"id\":\"d1-old-2\",\"no\":2,\"reference\":\"OMX-2612-0002-BBB\",\"kind\":\"parts\",\"name\":\"Second\",\"email\":\"s@example.com\"}'::jsonb, '[]'::jsonb) is not null")"
is "previous version cannot write a personal field" "permission" "$(old "update public.enquiries set name='changed' where source_id='d1-old-1'" | grep -o permission | head -1)"
is "copies the new version will finish" "2" "$(q "select count(*) from enquiries where source_id is not null and privacy_imported_at is null")"
P -d postgres -c "drop database omnex_up"
print "$fails failed"; exit $fails
