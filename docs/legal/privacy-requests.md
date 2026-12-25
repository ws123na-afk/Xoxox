# Privacy request procedure (draft)

For requests from a person about their own personal data: access, a copy (including in a common electronic format), correction, erasure, restriction, objection, and withdrawal of consent. Based on Federal Decree-Law No. 45 of 2021. Proposed company settings from the owner's legal review of 25 December 2026, **still to be confirmed by the owners**.

## Roles
- **Privacy representative:** the company manager. This is an operational role. It does not designate a statutory Data Protection Officer; whether one is needed is for the lawyer to confirm once the executive regulations are issued.
- **Erasure approval:** two different people, the manager and one designated shareholder. The number is the D1 setting `erase_approvals` (default 2, never below 1). Approvals older than `erase_approval_days` (default 7) no longer count.
- **Avoiding delay:** if the designated shareholder has not answered within 5 business days, any other owner may give the second approval. If only one owner can be reached and the 30-day target is at risk, the owners may lower `erase_approvals` to 1 for that request, record why in the privacy log, and set it back after.

## Targets (company targets, not statutory deadlines)
| Step | Target |
|---|---|
| Acknowledge the request | 2 business days |
| Resolve a routine request | 30 calendar days |
| Tell the person if more time is needed, and why | Before the 30 days run out |

## Steps
1. **Receive.** Requests come by email, WhatsApp or phone. Whoever receives one writes it down the same day: date, channel, what is asked, and the request reference if the person has one. Do not ask the person to explain why.
2. **Confirm identity.** Reply from the business mailbox to the email address stored on the request, or ask for the reference and one detail only the sender would know. Never ask for an identity document unless there is a real doubt, and delete it once checked.
3. **Find every copy.** D1 request and its R2 files; the dashboard database copy (Supabase), if request copying is switched on; the request alert email in the team mailbox; emails and WhatsApp messages with the person; quotations, invoices and exports.
4. **Check what must be kept.** Never erase records needed for an order or contract, an invoice or tax record (VAT at least 5 years, corporate tax at least 7 years, where they apply), an open dispute or claim, an investigation, or another legal duty. In D1 this is `keep_reason` (order, contract, dispute, investigation, legal); setting or clearing it needs a logged reason.
5. **Act.**
   - Access or copy: send the data found, in a readable file. Leave out other people's data.
   - Correction: correct it and say what changed.
   - Erasure: see below.
   - Restriction or objection: set a keep reason or mark the record so it is used only for the kept purpose.
   - Consent withdrawal: add a `consents` row with `given = 0`. (No marketing exists today.)
6. **Reply** in the language the person used. If any part is refused because the law requires keeping a record or the data is needed for a legal claim, say so and which part.
7. **Record** every action in the privacy log (`privacy_log`: action, who, reason). It cannot be changed or deleted.
8. **Complaints.** If the person is not satisfied, tell them they can complain to the UAE Data Office.

## Erasure, everywhere
1. Two approvals in the privacy log (`approveErasure` in `src/lib/erasure.ts`).
2. `eraseRequest`: D1 erases the personal details in place (the database refuses anything partial, unapproved or held), then the R2 files are deleted and `files_removed` is logged. If a file deletion fails, the request stays in `erasures_unfinished`; run it again.
3. Delete the dashboard copy, the alert email and any messages or exports, then `confirmCopiesRemoved`.
4. **Backups.** D1 keeps a restorable history for 7 days (Workers Free) or 30 days (Workers Paid). Erased details stay in that history until it expires and are then gone for good; Supabase backups follow its plan's backup period. The website code makes no other backups; if an owner exports data, that export is a copy to erase too. Never restore an older copy without first noting the references erased since then, and erase them again straight after the restore, because a restore also rolls back the privacy log. Keep that list (references and dates only, no personal details) in `private/`.
5. **Caches.** Requests are shown only in the staff dashboard. Check, when the dashboard goes live, that its pages are not stored by any shared cache. Browsers keep the form draft only until it is sent.

## Legal holds
- **Create:** an owner records the kind (order, contract, dispute, investigation, legal), a short note without customer details, and a review date within 12 months (`createHold`). The request cannot be erased while any hold is active.
- **Review:** on or before the review date (`holds_due_for_review` lists overdue ones), an owner records the review and sets the next date, again within 12 months (`reviewHold`). The date cannot move without a recorded review.
- **Release:** one owner releases and a different owner authorises, with a reason (`releaseHold`). Holds are never deleted.

## Changing privacy settings
One owner proposes a value with a reason (`proposeSetting`); a different owner approves it within 7 days, which applies it once (`approveSetting`). This covers the retention period, the number of erasure approvers (never below one) and how long an approval stays valid. Every proposal stays in `settings_changes`.

## After restoring a backup
1. Before anyone opens request data, run the restore check (`ensureErasuresApplied`; the dashboard runs it before showing requests). It reads the erasure ledger kept in R2 under `erasures/`, which a D1 restore does not touch, and erases again any request the restore brought back, releasing holds the restore revived.
2. Do not browse restored data in the Cloudflare console before the check has run.
3. Erase the dashboard copy the same way, using the same ledger.
