# Legal and privacy compliance

Status on 25 December 2026: the public privacy, terms and warranty pages are **drafts**, not yet reviewed by a UAE-licensed lawyer and not approved by the owners. Nothing in this folder means the website is legally compliant.

| Document | Where | Status |
|---|---|---|
| Privacy policy, terms, warranty (EN and AR) | `src/content/legal.ts`, shown at `/en|ar/legal/*` | Draft, version history in `versions` |
| Privacy request procedure | [privacy-requests.md](privacy-requests.md) | Draft, owners to adopt |
| Breach response procedure | [breach-response.md](breach-response.md) | Draft, owners to adopt |
| Processor and transfer register | [processors.md](processors.md) | Started, DPA status unknown |
| Retention schedule | [retention.md](retention.md) | Periods to be set by owners |
| Work left for other parts of the code | [handover.md](handover.md) | Not built yet |

## How a legal document changes
1. Edit the text in `src/content/legal.ts`, both languages in the same change.
2. Add an entry to `versions` (new id, date, what changed). Never rewrite an old entry.
3. `npm test` checks both languages are filled in, there are no dashes and no version is marked approved while `reviewed` is false.
4. After a UAE-licensed lawyer reviews a version, fill `reviewedBy` (firm, not a private person's details if the repository is public) and, after the owners approve in writing, `approvedBy` and `effective`. Only then set `reviewed` to true, which removes the draft notice and lets search engines index the pages.
5. Keep the written approval itself in `private/`, which Git ignores.

## Legal references used
Primary source: the UAE legislation portal, uaelegislation.gov.ae. The Civil Transactions Law is published there as legislation 4011 (the portal refuses automated downloads, so the text was not read here).
- Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data. In force; executive regulations not found as issued on 25 December 2026 (check the UAE Data Office). Article 29 gives six months to comply after they are issued.
- Federal Decree-Law No. 44 of 2021 establishing the UAE Data Office.
- Federal Law No. 15 of 2020 on Consumer Protection, with Cabinet Resolution No. 66 of 2023 (from the owner's legal review; not checked here).
- Federal Decree-Law No. 46 of 2021 on Electronic Transactions and Trust Services.
- Federal Decree-Law No. 25 of 2025, the Civil Transactions Law, in force from 1 June 2026, replacing Federal Law No. 5 of 1985. Commencement on 1 June 2026 confirmed by the owner's review against the portal and by law-firm summaries. Article numbers quoted in the owner's review (137, 257, 340, 468) are not checked here.

## Release checklist
Nothing here authorises a release. Each line needs evidence and the owners' written approval is last.

| # | Condition | State on 25 December 2026 |
|---|---|---|
| 1 | Customer forms record the notice version and use the approved acknowledgement | Not built (form session) |
| 2 | D1 and dashboard database privacy rules aligned | D1 done; dashboard database not built |
| 3 | File erasure implemented | Code and tests done (`src/lib/erasure.ts`); no dashboard button yet |
| 4 | Processor agreements documented | Register started; no DPA acceptance recorded |
| 5 | Cloudflare security settings verified | Not verified (no permission) |
| 6 | Database backup, staging migration and rollback tested | Not done |
| 7 | End-to-end erasure verified on staging | Not done |
| 8 | English and Arabic legal review completed | Clause comparison done; lawyer review pending |
| 9 | UAE-licensed lawyer sign-off | Pending |
| 10 | Owner approval recorded (`approvedBy`, `effective`) | Pending |

## Compliance status
Until the dashboard has a compliance page (see [handover.md](handover.md)), these database views are the live status: `requests_due_for_review`, `erasures_unfinished`, `consents_current`, and `privacy_log`. Processor agreements: [processors.md](processors.md). Document approvals: `versions` in `src/content/legal.ts`. Incidents: the breach records in `private/`.
