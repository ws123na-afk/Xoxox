# Release checklist: privacy and legal (the only checklist)

Branch `claude/release-integration`, checked 25 and 26 December 2026. Staging evidence is in [staging-run.md](staging-run.md). Nothing here authorises a release, a production migration, a data transfer or publishing the legal pages. The last three lines are the owners' and the lawyer's.

Status: **Done** (evidence below), **Partly**, **Open** (not done), **Owners** (decision or action only the owners can take).

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Branches integrated in order: form, then dashboard, then legal | Done | Merges `b7e2bd3`, `34682a4`; conflicts only in the tracker and one test file, both kept whole |
| 2 | Form records the acknowledged notice and uses the approved wording | Done | Local Worker: request saved with `privacy_version = draft-5`; wording checked in the browser in English and in Arabic at phone width (right-to-left correct); refused without the tick; a retried send saved once |
| 3 | Optional consent kept apart, append-only | Done | `consents` table and tests; no marketing consent collected |
| 4 | Two-person erasure, settings protected | Done | Tests: two different people, stale approvals ignored, settings only via a proposal a second person approves, used once |
| 5 | Legal holds: create, review, release with authorisation | Done | Tests: hold blocks erasure, review date within 12 months, release needs a different person, never deleted |
| 6 | Logs and holds hold no customer details | Done | Reasons and notes refuse email addresses, phone numbers and text over 300 characters (tested); ledger holds only id, reference, time |
| 7 | Erasure in D1 and file storage | Done | Staging Worker, from the dashboard: two shareholders approved, details and network hash blanked, photo deleted from R2 (the other request's photo kept), ledger holds id, reference and time only; only the manual "other copies" step stays open |
| 8 | Erasure in the dashboard database (Postgres) | Done | Staging found it **did not work** on the Cloudflare driver (erased ids reached Postgres as one string). Fixed and rerun: the copy is erased on the next page load, and its history too. Rules in `0013_request_privacy.sql` with tests |
| 9 | Restored backups re-apply erasures before data is shown | Done | Staging: both databases restored from before the erasure. The first request, a photo download, was refused and re-erased both databases. With the check broken on purpose, no page showed the restored person, the download gave 503 and an erasure approval was refused; repairing the check re-erased the copy. Covers pages, the download route and every change to a request. There are no exports or background jobs |
| 10 | Supabase copy off until agreements are approved | Done | Staging: with copying switched on but no approvals, nothing was copied; after one approval still nothing; after both (staging test records, one shareholder recording and another confirming) both requests copied. Staging also found the copy **was refused on the hosted driver** (JSON sent twice); fixed. No approval is recorded on the live site |
| 11 | Migration sequence on an isolated copy | Done | Postgres 17: all 13 dashboard migrations applied to an empty database. Cloudflare's local D1 engine: 0001 to 0003 with test data, backup, then 0004 and 0005; data kept; rules active; backup restored into a fresh database. Live D1 has 0001 to 0003; 0004 and 0005 pending |
| 12 | Combined tests, typecheck, build, dependency audit | Done | At the final commit: typecheck clean, 138 of 138 tests, `npm audit --omit=dev` 0 vulnerabilities, Next build and Worker build succeed |
| 12a | Dashboard privacy screens against D1 and R2 on a Worker | Done | Staging Worker with its own D1, R2 and Postgres: processor approvals, two-person erasure, hold (blocks erasure; released by a second shareholder), settings change (applied in both databases). Sign-in was a stand-in on this Mac, so the real Supabase sign-in and two-step code were not part of the run |
| 13 | Vercel outbound connections | Done | Project has no settings at all and sits behind Vercel sign-in; the code can only call outside services through settings it lacks |
| 14 | Cloudflare security configuration | Open | Login has zone read only, not bot or firewall settings. Seen from outside: no cookies on public pages, HTTPS redirect, HSTS, CSP, frame and content-type protections |
| 15 | English and Arabic equivalence | Partly | Clause-by-clause comparison applied (draft-4); final check is the lawyer's |
| 16 | Lawyer review pack | Done | `docs/legal/lawyer-review-pack.md`, generated from the page text |
| 17 | Software and SaaS: advertised for enquiry only | Done | Owners decided: advertise and take enquiries; no paid subscriptions, recurring payments or self-service purchase. Wording changed from "subscribe" to licence by quotation; terms draft-6 says so; a test fails on subscription, trial, checkout or monthly-price wording |
| 17a | Separate legal framework for each software product | Partly | `docs/legal/products/`: Tyre Pulse, EasyVoiceQuote, LoadPulse, ANUM360 OS, each listing the papers it needs. None is drafted; the lawyer drafts, the owners approve |
| 18 | Live database migration (backup, Time Travel bookmark, apply 0004 and 0005) | Owners | Not done; needs written approval |
| 19 | Processor agreements (Cloudflare, Supabase) and transfer assessments | Owners | Not accepted or recorded by anyone here |
| 20 | Retention periods, privacy representative, erasure approvers confirmed | Owners | Proposed defaults set: 365 days, 2 approvers, 7-day approval window |
| 20a | Error messages on refused privacy steps | Open | On staging, a refused erasure of a held request and a hold note with an email address both said "It could not be saved" instead of the reason, and a repeated approval by the same shareholder said "recorded" although it did not count. Rules held; only the wording is wrong |
| 20b | Database connection warnings on the Worker | Open | 85 "socket has been closed" warnings in the staging log after requests finished. Nothing failed; check on the live Worker logs after release |
| 21 | UAE-licensed lawyer sign-off | Owners | Pending |
| 22 | Owner approval recorded; draft notice removed | Owners | Pending; pages stay drafts (`reviewed = false`) |
