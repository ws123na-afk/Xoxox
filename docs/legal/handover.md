# Privacy work left for other parts of the code

Built here: D1 rules (`cloudflare/migrations/0004_privacy.sql`), the erasure steps (`src/lib/erasure.ts`), tests in `tests/cloudflare.test.ts`, `tests/erasure.test.ts` and `tests/legal.test.ts`. These pieces were left because other sessions own those files (the public form in the main checkout on `feat/domain-security-social`; the dashboard and its Postgres copy on `claude/dashboard-modules-3ab1cd`).

## Form (owner: form session)
1. Record the acknowledged notice: pass `current.id` from `src/content/legal.ts` as `privacy_version` in the D1 insert in `src/lib/requests.ts`, and the same column on the Postgres path. The column cannot change once set.
2. Wording on every enquiry and quotation form, required, linking the privacy page (still to be confirmed by the lawyer):
   - EN: "I acknowledge the Privacy Policy and understand that my personal information will be processed to respond to my enquiry, prepare quotations and fulfil any resulting contractual obligations."
   - AR: "أقرّ بأنني اطّلعت على سياسة الخصوصية، وأفهم أن بياناتي الشخصية ستُعالج للرد على استفساري وإعداد عروض الأسعار وتنفيذ أي التزامات تعاقدية تترتب على ذلك."
3. No marketing box. If marketing is ever added: separate, optional, unticked, one `consents` row per change.
4. Migration numbers: the form's `0003_submit_key.sql` and this branch's `0004_privacy.sql` touch different columns. Keep them in that order.

## Dashboard (owner: dashboard session)
5. **Keep request copying to Supabase switched off** (commit `ba5e640`) until the owners record the Supabase DPA and the transfer assessment for India. A setting that defaults to off is enough.
6. Owner-only erasure: two approvals (`approveErasure`), then `eraseRequest(db, { drop }, id, by)` with `drop` from `src/lib/storage.ts`, then erase the Postgres copy and alert emails and call `confirmCopiesRemoved`. Show `erasures_unfinished` with a retry.
7. Keep reasons: when a request becomes an order or contract, log `keep` and set `keep_reason`. Set `last_contact_at` when staff reply or quote.
8. Postgres copy: the same rules (notice version, keep reasons, two-person all-at-once erasure, append-only log and consents), with tests in `tests/rules.test.ts`.
9. Compliance page for owners: pending privacy requests, `requests_due_for_review`, held requests, `erasures_unfinished`, incidents, processor agreement status, and each legal document version with its approval state. Privacy requests and incidents need their own tables there; they do not exist yet.

## Release (owners)
10. Before applying `0004_privacy.sql` to the live D1 database: export a backup (`wrangler d1 export omnex --remote`), apply it to a staging copy with real-shaped test data, run the tests and a full erasure there, note the Time Travel bookmark for rollback, and get written owner approval. This branch has applied nothing to any live database.
