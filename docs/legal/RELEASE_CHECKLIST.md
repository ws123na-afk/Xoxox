# Release checklist: privacy and legal (the only checklist)

Branch `claude/release-integration`, checked 25 December 2026. Nothing here authorises a release, a production migration, a data transfer or publishing the legal pages. The last three lines are the owners' and the lawyer's.

Status: **Done** (evidence below), **Partly**, **Open** (not done), **Owners** (decision or action only the owners can take).

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Branches integrated in order: form, then dashboard, then legal | Done | Merges `b7e2bd3`, `34682a4`; conflicts only in the tracker and one test file, both kept whole |
| 2 | Form records the acknowledged notice and uses the approved wording | Done | Local Worker: request saved with `privacy_version = draft-5`; wording checked in the browser in English and in Arabic at phone width (right-to-left correct); refused without the tick; a retried send saved once |
| 3 | Optional consent kept apart, append-only | Done | `consents` table and tests; no marketing consent collected |
| 4 | Two-person erasure, settings protected | Done | Tests: two different people, stale approvals ignored, settings only via a proposal a second person approves, used once |
| 5 | Legal holds: create, review, release with authorisation | Done | Tests: hold blocks erasure, review date within 12 months, release needs a different person, never deleted |
| 6 | Logs and holds hold no customer details | Done | Reasons and notes refuse email addresses, phone numbers and text over 300 characters (tested); ledger holds only id, reference, time |
| 7 | Erasure in D1 and file storage | Done | Local Worker with local D1 and R2: details erased, stored photo deleted, ledger written, nothing unfinished |
| 8 | Erasure in the dashboard database (Postgres) | Done | `supabase/migrations/0013_request_privacy.sql` (dashboard session) with tests in `tests/rules.test.ts`; dashboard erase acts on D1 first, the copy follows |
| 9 | Restored backups re-apply erasures before data is shown | Done | Local restore test re-erased the request; the dashboard layout runs the check before any request data, and the copy re-applies erasures from D1 |
| 10 | Supabase copy off until agreements are approved | Done | Copy runs only with `OMNEX_COPY_REQUESTS=1` and both approvals recorded by two owners (`copyAllowed`, tested); none recorded |
| 11 | Migration sequence on an isolated copy | Done | Cloudflare's local D1 engine: 0001 to 0003 with test data, backup, then 0004 and 0005; data kept; rules active; backup restored into a fresh database. Live D1 has 0001 to 0003; 0004 and 0005 pending |
| 12 | Combined tests, typecheck, build, dependency audit | Done | At `2993cc5` (includes the dashboard fix `ebfd28b`, which runs the restore check before every page reads request data): typecheck clean, 135 of 135 tests, `npm audit --omit=dev` 0 vulnerabilities, Next build and Worker build succeed |
| 12a | Dashboard privacy screens against D1 and R2 on a Worker | Open | The server functions were run on the local Worker; the dashboard's own screens calling them were not. Run each screen (erase, holds, settings, processor approvals) on a staging Worker before release |
| 13 | Vercel outbound connections | Done | Project has no settings at all and sits behind Vercel sign-in; the code can only call outside services through settings it lacks |
| 14 | Cloudflare security configuration | Open | Login has zone read only, not bot or firewall settings. Seen from outside: no cookies on public pages, HTTPS redirect, HSTS, CSP, frame and content-type protections |
| 15 | English and Arabic equivalence | Partly | Clause-by-clause comparison applied (draft-4); final check is the lawyer's |
| 16 | Lawyer review pack | Done | `docs/legal/lawyer-review-pack.md`, generated from the page text |
| 17 | Terms cover the services the site lists as open | Owners | The site lists software, IT, AI, design and SaaS services as open; the terms were written for parts supply. Decide: mark them not open, or have the lawyer draft terms for them |
| 18 | Live database migration (backup, Time Travel bookmark, apply 0004 and 0005) | Owners | Not done; needs written approval |
| 19 | Processor agreements (Cloudflare, Supabase) and transfer assessments | Owners | Not accepted or recorded by anyone here |
| 20 | Retention periods, privacy representative, erasure approvers confirmed | Owners | Proposed defaults set: 365 days, 2 approvers, 7-day approval window |
| 21 | UAE-licensed lawyer sign-off | Owners | Pending |
| 22 | Owner approval recorded; draft notice removed | Owners | Pending; pages stay drafts (`reviewed = false`) |
