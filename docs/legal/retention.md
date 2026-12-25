# Retention schedule (draft)

Proposals from the owner's legal review of 25 December 2026, set as defaults in D1. **The owners confirm or change them.** Nothing is erased automatically: the database lists records due for review, and erasure follows [privacy-requests.md](privacy-requests.md).

| Record | Period | Where it is set | Status |
|---|---|---|---|
| Request that led to no order | Reviewed 12 months after the last meaningful interaction (`last_contact_at`, or the request time if never set) | D1 `privacy_settings.request_without_order` = 365 days | Default set, owners to confirm |
| Request linked to an active contract or order | Kept with those records | D1 `keep_reason` = `contract` or `order` | Needs the dashboard to set it (see handover) |
| Dispute, investigation, legal hold | Until legally cleared | D1 `keep_reason` = `dispute`, `investigation` or `legal` | Manual, logged |
| VAT records and invoices | At least 5 years, where VAT applies, subject to legal exceptions | Dashboard finance records | Confirm with the accountant |
| Corporate tax records | At least 7 years after the tax period (Federal Tax Authority) | Dashboard finance records | Confirm with the accountant |
| Helper usage ledger | About 2 days | Automatic, `assistant_tidy` trigger | Built |
| D1 restorable history | 7 or 30 days, by Cloudflare plan | Cloudflare | Fixed by plan |
| Form draft in the browser | Until sent or the tab is closed | Browser session storage | Built |
| Marketing consent | Not used today | D1 `consents` (append-only) | Do not collect until marketing exists |

To change a period: on the dashboard Privacy page, one shareholder proposes the new value with a reason and a different shareholder confirms it within 7 days. The database refuses a direct change (`0005_privacy_admin.sql`), and every proposal stays in `settings_changes`.

`select * from requests_due_for_review` lists closed requests past the period that nothing requires keeping. `select * from erasures_unfinished` lists erasures whose files or copies are not yet confirmed removed.
