# Retention schedule (draft)

Periods per kind of record. The suggestions come from the owner's legal review; **the owners decide**. Nothing is erased automatically: the database lists records due for review, and a person erases them through the privacy request steps.

| Record | Suggested period | Where it is set | Status |
|---|---|---|---|
| Request that led to no order | 12 months after it is closed, if no longer needed | D1 `privacy_settings` row `request_without_order` (days; null means not set) | Not set: owners to decide |
| Request that led to an order | Kept with the order records; never erased while needed for tax, accounting or a claim | D1 `keep_reason = 'order'` | Needs the dashboard to set it (see handover) |
| Request under dispute or claim | Until the dispute is settled and the claim period has passed | D1 `keep_reason = 'dispute'` | Manual |
| VAT records and invoices | At least 5 years, where VAT applies (Federal Tax Authority) | Dashboard finance records | Confirm with the accountant |
| Corporate tax records | At least 7 years after the tax period (Federal Tax Authority) | Dashboard finance records | Confirm with the accountant |
| Helper usage ledger | About 2 days | Automatic, `assistant_tidy` trigger | Built |
| Form draft in the browser | Until sent or the tab is closed | Browser session storage | Built |
| Marketing consent | Not used today | n/a | Do not add without separate, optional, unticked, logged consent |

To set a period in D1 (example, 365 days), once the owners decide:

```sql
update privacy_settings set days = 365 where key = 'request_without_order';
```

Then `select * from requests_due_for_review` lists closed requests older than that which nothing requires keeping.
