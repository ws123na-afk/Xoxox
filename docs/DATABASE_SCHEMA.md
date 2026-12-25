# Database schema
`0001_core.sql` tables and access, `0002_rules.sql` business rules, `0003_seats.sql` one settings row and three seats. Planning data sits in the ignored `private/` folder.
- **People:** members, settings
- **Work:** tasks, task_dependencies, phases, decisions, votes, meetings, projects, comments
- **Customers:** enquiries, customers, opportunities, quotations, subscriptions, campaigns
- **Supply:** suppliers, products (view `catalogue` is the only public read), purchase_orders
- **Money:** ledger, contributions
- **Company:** compliance, risks, files, audit_log
- **Establishment (`0004_establishment.sql`):** setup_items, setup_dependencies, setup_confirmations. `files.setup_id` links a document to its item, `settings.setup_starts` is day 1 of the 30-day roadmap

- **Inventory and margins (`0009_inventory_margins.sql`):** stock_movements (append-only: receipt, issue, adjustment, customer_return, supplier_return; fixed adjustment reasons with a direction; one reversal per movement), cost_lines (per quotation, AED or currency with rate). New columns: products.avg_cost, products.reorder_level, quotations.decision_id, settings.min_margin. Views: products_read, quotations_read, stock_movements_read (money filled for shareholders only), product_margins and margin_summary (shareholders only). products and quotations money columns are no longer readable from the tables; `stock` and `avg_cost` are written only by the movement trigger
Every working table has id, created_by, created_at, updated_at, archived_at. Nothing can be deleted by the app.
**Still to add from the brief:** manufacturers and equipment compatibility as separate tables, sales orders, shipments, invoices, brokerage commissions, warranty claims, support tickets, customer and supplier logins.
