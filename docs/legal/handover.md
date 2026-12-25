# Privacy work left for other parts of the code

The D1 database rules are built (`cloudflare/migrations/0003_privacy.sql`, tests in `tests/cloudflare.test.ts`). These pieces were left out because other sessions were editing those files at the same time (the public form and request saving in the main checkout, the dashboard and its Postgres copy of requests on `claude/dashboard-modules-3ab1cd`).

1. **Record which privacy notice was acknowledged.** In `src/lib/requests.ts`, pass `current.id` from `src/content/legal.ts` as `privacy_version` when inserting into D1 (and the same column in the Postgres path). The column exists in D1 and cannot change once set.
2. **Consent wording on every enquiry and quotation form** (`src/components/EnquiryForm.tsx`). Proposed by the owner's review, still to be confirmed by the lawyer:
   - EN: "I acknowledge the Privacy Policy and understand that my personal information will be processed to respond to my enquiry, prepare quotations and fulfil any resulting contractual obligations."
   - AR: "أقرّ بأنني اطّلعت على سياسة الخصوصية، وأفهم أن بياناتي الشخصية ستُعالج للرد على استفساري وإعداد عروض الأسعار وتنفيذ أي التزامات تعاقدية تترتب على ذلك."
   - Keep it required, link the privacy page, and do not add a marketing box until marketing exists. When it does: separate, optional, unticked, stored with time and notice version.
3. **Erase in the dashboard.** An owner-only action that writes a `privacy_log` row (`erase`, who, reason) and then the erasing update in D1, deletes the request's files from R2 (`drop` in `src/lib/storage.ts`), and erases the Postgres copy the same way. Refuse when an order, invoice or open dispute exists.
4. **Keep reasons from the dashboard.** When a request turns into an order, log `keep` and set `keep_reason = 'order'` in D1, so it cannot be erased while records must be kept.
5. **Postgres side.** The Postgres copy of requests (migration 0007 on the dashboard branch) needs the same rules: privacy version, keep reason, logged all-at-once erasure, an unchangeable privacy log, with tests in `tests/rules.test.ts`.
6. **Review list.** Show `requests_due_for_review` to owners once a retention period is set.
7. **Production.** Apply `0003_privacy.sql` to the live D1 database (`wrangler d1 migrations apply omnex --remote`) only with owner approval, after the branch is merged.
