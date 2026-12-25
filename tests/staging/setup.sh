#!/bin/zsh
# Isolated local staging: a throwaway Postgres 17 with TLS (certificate checked by the app), plus D1 and R2 emulated by wrangler.
# Nothing remote, nothing paid. Data lives in $OMNEX_STAGING_DIR (default $TMPDIR/omnex-staging) and is wiped on each run.
set -e; export LC_ALL=C LANG=C
H=${0:A:h}; R=${H:h:h}; S=${OMNEX_STAGING_DIR:-${TMPDIR:-/tmp}/omnex-staging}; P=55432; mkdir -p $S
pg_ctl -D $S/pg stop -m fast >/dev/null 2>&1 || true
rm -rf $S/pg $S/d1 $S/tls; mkdir -p $S/tls; cd $S/tls
openssl req -x509 -newkey rsa:2048 -nodes -keyout ca.key -out ca.crt -days 2 -subj /CN=omnex-staging-ca 2>/dev/null
openssl req -newkey rsa:2048 -nodes -keyout server.key -out server.csr -subj /CN=localhost 2>/dev/null
print "subjectAltName=DNS:localhost" > ext; openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -out server.crt -days 2 -extfile ext 2>/dev/null; chmod 600 server.key
initdb -D $S/pg -U postgres --auth=trust --locale=C --encoding=UTF8 >/dev/null
cat >> $S/pg/postgresql.conf <<C
port = $P
listen_addresses = 'localhost'
unix_socket_directories = '$S'
ssl = on
ssl_cert_file = '$S/tls/server.crt'
ssl_key_file = '$S/tls/server.key'
timezone = 'UTC'
C
print "hostssl all all 127.0.0.1/32 trust\nhostssl all all ::1/128 trust\nlocal all all trust" > $S/pg/pg_hba.conf
pg_ctl -D $S/pg -l $S/pg.log start -w >/dev/null
psql -h $S -p $P -U postgres -qc 'create database omnex' >/dev/null
for f in $R/supabase/local/00_supabase_shim.sql $R/supabase/migrations/*.sql; do
  psql -h $S -p $P -U postgres -d omnex -q -v ON_ERROR_STOP=1 --single-transaction -f $f >/dev/null 2>$S/migrate.err || { print "MIGRATION FAILED: ${f:t}"; cat $S/migrate.err; exit 1; }
  print "applied ${f:t}"
done
cd $R && npx wrangler d1 migrations apply omnex-staging --local --persist-to $S/d1 -c $H/wrangler.staging.jsonc 2>&1 | grep -E "✅|✘|error" | sed 's/^/d1: /'
