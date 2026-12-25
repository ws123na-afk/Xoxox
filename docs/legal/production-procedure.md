# Production release: backup, migration, checks and rollback

**Status: prepared, not run.** Every step changes production, so each one needs the owners' written approval first. The owner types every command that contains a password or key. Nothing here turns on copying requests to Supabase or removes the draft notice from the legal pages.

State on 26 December 2026:

| System | Live now | To apply |
|---|---|---|
| D1 `omnex` (website requests) | 0001 to 0003 | `0004_privacy.sql`, `0005_privacy_admin.sql` |
| Supabase `omnex` (dashboard) | 0001 to 0006 | 0007 to 0013 |
| R2 `omnex-private` (files and erasure ledger) | no schema | none |
| Worker `omnex-gulf-solutions` | the current site | the build of the approved commit |

Order: D1 first, then Supabase, then the code. The D1 and Supabase changes only add columns, tables and rules, so the site running today keeps working on the new schema. The new code needs both.

## 0. Before the window
- [ ] Hosted staging passed (release checklist, row 12b).
- [ ] The commit to release is fixed and is the one staging tested.
- [ ] The owners have approved this window in writing, with the date and who is present.
- [ ] `OMNEX_COPY_REQUESTS` is not set on the live Worker. Copying stays off.

## 1. Back up
1. D1: record the restore point and take a copy.
   ```bash
   npx wrangler d1 time-travel info omnex
   ```
   ```bash
   npx wrangler d1 export omnex --remote --output backups/omnex-d1-before-0004.sql
   ```
   Write down the bookmark the first command prints. Time Travel keeps 30 days on the Paid plan and 7 days on Free.
2. Supabase: take a copy before migrating. Use Database, Backups in the Supabase dashboard (Pro keeps daily backups), and also take a logical copy, which the owner runs with the connection string:
   ```bash
   pg_dump "$OMNEX_DB_URL" -Fc -f backups/omnex-pg-before-0007.dump
   ```
3. R2 is not migrated. The erasure ledger under `erasures/` must never be deleted: after any restore, it is what erases requests again.
4. Keep the `backups/` folder off Git. It holds personal data, so delete it once the release is accepted.

## 2. Migrate
1. D1:
   ```bash
   npx wrangler d1 migrations apply omnex --remote
   ```
2. Supabase: apply 0007 to 0013 in order, from the Supabase SQL editor or with the Supabase CLI, which the owner runs. `supabase db push` is blocked for assistants on this machine on purpose.

## 3. Check before deploying the code
D1:
```bash
npx wrangler d1 execute omnex --remote --command "select name from d1_migrations order by id"
```
```bash
npx wrangler d1 execute omnex --remote --command "select key, value from privacy_settings; select allowed from request_copy_allowed; select count(*) from erasures_unfinished"
```
Expected:
- the migrations list ends with `0005_privacy_admin.sql`;
- the settings are 7, 2 and 365;
- `allowed` is 0;
- unfinished erasures are 0;
- the number of requests matches before and after.

Supabase: the migration list ends with `0013_request_privacy`, and `select count(*) from enquiries` matches the count before.

## 4. Deploy the code
Build with the production addresses (DEPLOYMENT_PLAN.md, Cloudflare Workers, step 4) and deploy.

## 5. Check after deploying
- [ ] Send one test request through the form. It gets a reference and is saved with `privacy_version = 'draft-6'`.
- [ ] The alert email arrives and carries only the reference.
- [ ] Each owner signs in with their password and two-step code.
- [ ] The privacy page opens and shows "Copy to this dashboard: Not allowed yet".
- [ ] Erase the test request with two owners: its details and photo are gone, and it is listed under unfinished only for "other copies".
- [ ] The Worker logs show no errors other than the known "socket has been closed" warnings (release checklist, row 20b).

## 6. Roll back
Only for a failed check above, and only on the owners' decision.
- **Code:** redeploy the previous version from the Cloudflare dashboard (Workers, Deployments) or with `npx wrangler rollback`.
- **D1:** keep the new schema if you can, because the old code works with it. If you must go back:
  ```bash
  npx wrangler d1 time-travel restore omnex --bookmark=<bookmark from step 1>
  ```
  Requests sent after the bookmark are lost by this. Export them first:
  ```bash
  npx wrangler d1 execute omnex --remote --command "select * from enquiries where created_at > '<release time>'" --json
  ```
- **Supabase:** there are no down migrations. Restore the backup from step 1 in the Supabase dashboard, or restore the logical copy into the same project.
- **After any restore:** open the dashboard once before anyone reads request data. Its restore check reads the R2 ledger and erases again every request that the restore brought back (staging-run.md, Restore). If the check cannot run, request details stay hidden.
