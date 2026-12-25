# Staging run, 26 December 2026

An isolated copy, on one Mac, of what runs on Cloudflare. Nothing here touched the live site, the live D1 database, the live R2 bucket, Supabase or any real account.

## Setup
- **Worker:** the OpenNext build of `claude/release-integration`, run with `wrangler dev --local`. Same code as production. Differences:
  - The `global_fetch_strictly_public` flag is off, so the Worker could reach the stand-in below.
  - The AI helper is off.
  - There is no email binding.
- **Website record:** a local D1 database with migrations 0001 to 0005, plus local R2 storage.
- **Dashboard database:** Postgres 17 holding the 13 dashboard migrations, reached through a local Hyperdrive connection. This is the same driver and settings as production.
- **Sign-in:** a stand-in answering the one sign-in check the dashboard makes, for three test seats (A, B, C). The real Supabase sign-in and the two-step code were **not** tested here.
- **Test data:** test values only. Two requests (`OMX-2612-0001-DDF` and `OMX-2612-0002-BCB`), each with one photo. Processor approvals were recorded only as "STAGING TEST ONLY".

## Results
| Step | Result |
|---|---|
| Form | Both requests saved with notice version `draft-6` |
| Copy gate | Copying switched on but no approvals: 0 copied. One approval: 0. Both (A recorded, B confirmed): both requests and photos copied |
| Erasure | A approved; a second approval by A still showed 1 of 2; B approved and erased. D1: name and email `[erased]`, phone, message and network hash blanked. R2: that photo deleted, the other kept. Ledger: id, reference, time only. Next page load: the dashboard copy and its history erased |
| Hold | A placed a dispute hold (a note with an email address was refused). Erasure of the held request was refused even after two approvals. B asked to release; A released. Details kept |
| Setting | A proposed 180 days, B confirmed; applied once in D1 and Postgres |
| Restore | Both databases restored from before the erasure. First request: download of the erased photo, refused (404). That request re-erased both databases (`reapply` by `restore check`); the kept photo still downloaded |
| Check fails | Erasure check broken on purpose and both databases restored again, so the dashboard copy held the erased person. Request list, record, privacy and activity pages showed only "Request details are hidden"; the overview showed the reference only; no page had the name, email or phone. Download: 503. An erasure approval: refused. After repair: re-erased, pages normal |

## Bugs found and fixed in this run
1. **Copy refused on the hosted driver.** The production Postgres driver encoded `JSON.stringify(...)` a second time for `$1::jsonb`. Every copied request was refused as "incomplete". The local engine used by the tests does not do this. Fixed by casting through text (`$1::text::jsonb`). `tests/sql-params.test.ts` fails on the old form.
2. **Erasures never reached the dashboard copy on Cloudflare.** The erased ids array reached Postgres as one string ("malformed array literal"), including after a restore. Fixed by sending JSON and rebuilding the array in SQL. Tested in the same file.
3. **Pages showed request details when the check failed.** The download and request changes didn't wait for the check at all. Fixed: they now fail closed (see the checklist, rows 9 and 12a).

## Not covered
- The real Supabase sign-in and two-step code.
- Email copies. Request alerts carry only the reference and a link, so there's nothing personal to erase there.
- The live Cloudflare zone settings.
- A real D1 Time Travel restore. The restore was simulated by replacing the D1 file.
