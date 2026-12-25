# Owner approval pack: OMNEX Gulf Solutions F.Z.C.

For the owners to decide and sign. Prepared 26 December 2026 on branch `claude/release-integration`. **Nothing here is accepted, approved or switched on yet.** The website does not say it is legally compliant, and the legal pages stay drafts until sections 1 and 6 are signed.

Each section ends with a decision line. A decision counts once it is written here (or in the minutes) with the date and the names of the owners who agreed.

## 1. Final legal documents
- **Text:** [lawyer-review-pack.md](lawyer-review-pack.md). It is generated from the website text: privacy policy, terms, and warranty and returns, in English and Arabic, at version draft-6.
- **Questions for the lawyer:** listed at the top of the pack.
- **Scope:** the terms cover parts supply by quotation, plus software and technology services by quotation and enquiry only. Payments, marketplace sales and subscriptions are switched off.

Decision: a UAE-licensed lawyer has reviewed draft-6 (name, firm, date): ________. Changes required: ________.

## 2. Processor agreements
Full register: [processors.md](processors.md).

| Provider | Agreement to accept and keep | Needed for | Accepted by, date |
|---|---|---|---|
| Cloudflare (Workers, D1, R2, Workers AI, Email) | Cloudflare Data Processing Addendum, in the Cloudflare dashboard | The website as it runs today | |
| Supabase | Supabase DPA, in the organisation settings | The dashboard database, and any copy of website requests | |
| Resend | Resend DPA | Only if `RESEND_API_KEY` is ever set (not set today) | |
| Vercel | None needed today: the project holds no customer data | If it is kept, record why; otherwise remove it | |

Decision: agreements accepted as listed above: ________.

## 3. International transfer assessments
Federal Decree-Law No. 45 of 2021, Articles 22 and 23. One assessment per transfer. Each needs:
- the data;
- the destination;
- the route (adequate country, or a contract binding the receiver, Article 23(1)(a));
- the agreement relied on;
- the safeguards (encryption, access, deletion);
- the date and the owners who agreed.

| Transfer | Data | Destination | Route, agreement | Assessed by, date |
|---|---|---|---|---|
| Website requests (D1) | Contact and request details | Western Europe | | |
| Attachments (R2) | Photos and PDFs | Eastern Europe | | |
| Request handling on Cloudflare's network | Everything sent through the site | Global | | |
| Dashboard database (Supabase) | Staff and business records; request copies if allowed | India (Mumbai) | | |

Copying website requests into the dashboard stays off until both the Supabase DPA and the India transfer assessment are recorded in the dashboard by two owners. The dashboard checks this itself.

Decision: transfers assessed as above: ________.

## 4. Privacy responsibilities
| Role | Proposed | Decision |
|---|---|---|
| Privacy representative (receives requests, runs [privacy-requests.md](privacy-requests.md)) | The company manager. Not a statutory Data Protection Officer unless the law requires one | |
| Erasure approvers | Two different shareholders within 7 days (the manager and one designated shareholder) | |
| Release of a legal hold | A shareholder other than the one asking | |
| Breach response lead | The company manager, following [breach-response.md](breach-response.md) | |
| Request answer target | Acknowledge in 2 business days, answer in 30 calendar days (company targets, not legal deadlines) | |

## 5. Retention schedule
Full schedule: [retention.md](retention.md).

| Record | Proposed period | Decision |
|---|---|---|
| Request without an order | Reviewed 12 months after the last meaningful contact | |
| Requests linked to an order, contract, dispute or investigation | Kept while that lasts (legal hold) | |
| VAT records | At least 5 years, confirm with the accountant | |
| Corporate tax records | At least 7 years after the tax period, confirm with the accountant | |

## 6. Software products
Each product has its own legal framework, apart from the website: [products/](products/README.md) covers Tyre Pulse, EasyVoiceQuote, LoadPulse and ANUM360 OS. No product paper is drafted. Until they are, each product is offered by written quotation and signed agreement only. Paid subscriptions, recurring payments and self-service purchases stay off.

Decision: who drafts the product papers, and by when: ________.

## 7. Release approval
- [ ] Sections 1 to 5 decided and signed.
- [ ] Hosted staging passed (release checklist, row 12b).
- [ ] Release window approved for [production-procedure.md](production-procedure.md): date ________, owners present ________.
- [ ] After a clean release and the lawyer's sign-off, approve removing the draft notice (`reviewed = true`, with the version's reviewer, approver and in-force date): ________.
