# Database schema
`0001_core.sql` tables and access, `0002_rules.sql` business rules, `0003_seats.sql` one settings row and three seats. Planning data sits in the ignored `private/` folder.
- **People:** members, settings
- **Work:** tasks, task_dependencies, phases, decisions, votes, meetings, projects, comments
- **Customers:** enquiries, customers, opportunities, quotations, subscriptions, campaigns
- **Supply:** suppliers, products (view `catalogue` is the only public read), purchase_orders
- **Money:** ledger, contributions
- **Sales and money owed (`0011_sales_invoices_payments.sql`):** sales_orders (one per accepted quotation), shipments, invoices (with credit notes, `kind`), bills (supplier invoices), payments (in against an invoice, out against a bill). Numbers come from `app.next_number` (gapless per series and year: SO, SHP, INV, CN, BILL, RCPT, PAY). Views `pnl_lines` (one list for profit and loss, so nothing counts twice) and `ageing` (receivables and payables by age), both owner-only. New columns: `settings.company_trn`, `company_address`, `vat_registered`; `customers.address`, `trn`
- **Company:** compliance, risks, files, audit_log
- **Establishment (`0004_establishment.sql`):** setup_items, setup_dependencies, setup_confirmations. `files.setup_id` links a document to its item, `settings.setup_starts` is day 1 of the 30-day roadmap
- **Agreements (`0010_agreements.sql`):** agreements, plus `files.agreement_id` for the signed copies. `ends_on` and `notice_by` are set by trigger from `starts_on`, `term_months` and `notice_days`. `value` is not readable by the `authenticated` role directly: the dashboard reads view `agreement_list` (security invoker), which returns the value only to shareholders (`app.agreement_value`) and adds `counterparty`, the current period end `ends` (automatic renewals roll forward), its `notice` date and `standing` (active, expiring, ended) for signed agreements. Statuses: draft, in_review, signed, terminated

- **Work log (`0008_work_log.sql`):** work_logs (one per member per day, statuses draft, submitted, returned, reviewed; reviewed is locked). Staff insert and update their own rows only. `app.can_see_comment` decides who reads and writes each comment thread; comments also accept work_logs, agreements, invoices and sales_orders

- **Inventory and margins (`0009_inventory_margins.sql`):** stock_movements (append-only: receipt, issue, adjustment, customer_return, supplier_return; fixed adjustment reasons with a direction; one reversal per movement), cost_lines (per quotation, AED or currency with rate). New columns: products.avg_cost, products.reorder_level, quotations.decision_id, settings.min_margin. Views: products_read, quotations_read, stock_movements_read (money filled for shareholders only), product_margins and margin_summary (shareholders only). products and quotations money columns are no longer readable from the tables; `stock` and `avg_cost` are written only by the movement trigger
Every working table has id, created_by, created_at, updated_at, archived_at. Nothing can be deleted by the app.
**Still to add from the brief:** manufacturers and equipment compatibility as separate tables, brokerage commissions, warranty claims, support tickets, customer and supplier logins.
