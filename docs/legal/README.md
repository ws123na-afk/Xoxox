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
- Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data. In force; executive regulations not found as issued on 25 December 2026 (check the UAE Data Office). Article 29 gives six months to comply after they are issued.
- Federal Decree-Law No. 44 of 2021 establishing the UAE Data Office.
- Federal Law No. 15 of 2020 on Consumer Protection, with Cabinet Resolution No. 66 of 2023 (from the owner's legal review; not checked here).
- Federal Decree-Law No. 46 of 2021 on Electronic Transactions and Trust Services.
- Federal Decree-Law No. 25 of 2025, the Civil Transactions Law, in force from 1 June 2026, replacing Federal Law No. 5 of 1985. Confirmed by several law-firm summaries, not by the official gazette text. Article numbers quoted in the owner's review (137, 257, 340, 468) are not checked here.
