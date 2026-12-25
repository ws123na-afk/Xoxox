-- Sales flow and money owed: quotation > sales order > shipment > invoice > payment, and supplier bills > payment out.
-- Every rule is here, so no screen or script can skip it. Money tables are readable by shareholders only.
-- Research behind the choices: Xero (issued invoices locked, fix by credit note), QuickBooks (void instead of delete, one payment per document in v1),
-- Zoho Inventory and Odoo (order made from the confirmed quotation, cancel blocked once fulfilled or invoiced), Stripe (ageing buckets), UAE FTA (tax invoice particulars).

-- Company tax details. Empty until the owners fill them in; nothing is guessed.
alter table public.settings add column company_trn text check (company_trn ~ '^[0-9]{15}$'), add column company_address text check (length(company_address) <= 500), add column vat_registered boolean;
grant update (company_trn, company_address, vat_registered) on public.settings to authenticated;
-- A tax invoice shows the buyer's address and, when registered, the buyer's TRN.
alter table public.customers add column address text check (length(address) <= 500), add column trn text check (trn ~ '^[0-9]{15}$');

create or replace function app.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Dubai')::date $$;
-- VAT to the nearest fils (Executive Regulation Art. 61). Rates are whole percent: 5 standard, 0 zero rated or exempt.
create function app.vat(amount numeric, rate int) returns numeric language sql immutable set search_path = '' as $$ select round(amount * rate / 100.0, 2) $$;

-- Gapless numbers per series and year (INV-2026-0001). A failed save rolls the counter back too, so no number is skipped.
create table app.counters (series text not null, year int not null, last int not null, primary key (series, year));
revoke all on app.counters from public, anon, authenticated;
create function app.next_number(p_series text, p_day date) returns text language plpgsql security definer set search_path = '' as $$
declare n int; y int := extract(year from p_day)::int;
begin
  if pg_trigger_depth() = 0 then raise exception 'Numbers are issued by the system.'; end if; -- only from a rule, so nobody can use one up by hand
  insert into app.counters as c (series, year, last) values (p_series, y, 1) on conflict (series, year) do update set last = c.last + 1 returning c.last into n;
  return p_series || '-' || y || '-' || lpad(n::text, 4, '0');
end $$;

create table public.sales_orders (
  number text unique, quotation_id uuid not null unique references public.quotations(id), customer_id uuid references public.customers(id),
  description text, amount numeric(14,2) check (amount > 0), vat_rate int not null default 5 check (vat_rate in (0,5)), customer_po_ref text, notes text,
  status text not null default 'open' check (status in ('open','partly_shipped','shipped','invoiced','closed','cancelled'))
);
create table public.shipments (
  number text unique, sales_order_id uuid not null, status text not null default 'preparing' check (status in ('preparing','shipped','delivered')),
  shipped_on date, carrier text, tracking text, incoterm text, complete boolean not null default false, note text
);
create table public.invoices (
  number text unique, kind text not null default 'invoice' check (kind in ('invoice','credit_note')), credits_invoice_id uuid,
  customer_id uuid references public.customers(id), sales_order_id uuid,
  division text not null check (division in ('technology','automotive','industrial','connect','commerce','global','shared')),
  description text not null, subtotal numeric(14,2) not null check (subtotal > 0), vat_rate int not null default 5 check (vat_rate in (0,5)),
  vat numeric(14,2) not null default 0, total numeric(14,2) not null default 0,
  issue_date date, supply_date date, due_date date, paid_amount numeric(14,2) not null default 0, credited_amount numeric(14,2) not null default 0,
  status text not null default 'draft' check (status in ('draft','issued','partly_paid','paid','void')),
  issued_by uuid references public.members(id), issued_at timestamptz, void_reason text, voided_by uuid references public.members(id), voided_at timestamptz,
  -- what the document said when it was issued, so a later change to settings or the customer does not rewrite it
  seller_address text, seller_trn text, seller_vat_registered boolean, buyer_name text, buyer_address text, buyer_trn text,
  check ((kind = 'invoice') = (credits_invoice_id is null))
);
create table public.bills (
  number text unique, supplier_id uuid references public.suppliers(id), purchase_order_id uuid references public.purchase_orders(id), supplier_ref text not null,
  division text not null check (division in ('technology','automotive','industrial','connect','commerce','global','shared')),
  description text not null, subtotal numeric(14,2) not null check (subtotal > 0), vat_rate int not null default 5 check (vat_rate in (0,5)),
  vat numeric(14,2) not null default 0, total numeric(14,2) not null default 0, bill_date date not null, supply_date date, due_date date,
  paid_amount numeric(14,2) not null default 0, status text not null default 'draft' check (status in ('draft','issued','partly_paid','paid','void')),
  issued_by uuid references public.members(id), issued_at timestamptz, void_reason text, voided_by uuid references public.members(id), voided_at timestamptz
);
create table public.payments (
  number text unique, direction text not null default 'in' check (direction in ('in','out')), invoice_id uuid, bill_id uuid,
  amount numeric(14,2) not null check (amount > 0), paid_on date not null, method text not null check (method in ('bank_transfer','cash','cheque','card_terminal','other')),
  reference text check (length(reference) <= 120), note text check (length(note) <= 2000), decision_id uuid references public.decisions(id),
  status text not null default 'recorded' check (status in ('recorded','submitted','approved','rejected','void')),
  approved_by uuid references public.members(id), approved_at timestamptz, void_reason text, voided_by uuid references public.members(id), voided_at timestamptz,
  check ((invoice_id is null) <> (bill_id is null))
);

do $$ declare t text; begin
  foreach t in array array['sales_orders','shipments','invoices','bills','payments'] loop
    execute format('alter table public.%I add column id uuid primary key default gen_random_uuid(), add column created_at timestamptz not null default now(), add column created_by uuid references public.members(id), add column updated_at timestamptz not null default now(), add column archived_at timestamptz', t);
    execute format('alter table public.%I enable row level security', t);
    -- Shipments carry no amounts, so staff may read them. Everything else here is money and owner-only.
    execute format('create policy read on public.%I for select to authenticated using (%s)', t, case when t = 'shipments' then 'app.is_member()' else 'app.is_shareholder()' end);
    execute format('create policy add on public.%I for insert to authenticated with check (app.is_shareholder())', t);
    execute format('create policy edit on public.%I for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);   -- no delete: voided, never erased
    execute format('create trigger a_stamp before insert or update on public.%I for each row execute function app.stamp()', t);
    execute format('create trigger z_audit after insert or update on public.%I for each row execute function app.audit()', t);
  end loop;
end $$;
alter table public.shipments add foreign key (sales_order_id) references public.sales_orders(id);
alter table public.invoices add foreign key (credits_invoice_id) references public.invoices(id), add foreign key (sales_order_id) references public.sales_orders(id);
alter table public.payments add foreign key (invoice_id) references public.invoices(id), add foreign key (bill_id) references public.bills(id);
create index on public.shipments (sales_order_id); create index on public.invoices (sales_order_id); create index on public.invoices (credits_invoice_id);
create index on public.payments (invoice_id); create index on public.payments (bill_id); create index on public.bills (purchase_order_id);

-- Recount what was paid and credited, and move the status. Called by rules only.
create function app.refresh_invoice(inv uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i public.invoices; p numeric; cr numeric; st text;
begin
  if pg_trigger_depth() = 0 then raise exception 'Only the rules recount an invoice.'; end if;
  select * into i from public.invoices where id = inv for update;
  if i.id is null or i.status not in ('issued','partly_paid','paid') then return; end if;
  select coalesce(sum(amount), 0) into p from public.payments where invoice_id = i.id and status = 'recorded';
  select coalesce(sum(total), 0) into cr from public.invoices where credits_invoice_id = i.id and status = 'issued';
  st := case when i.kind = 'credit_note' then 'issued' when p > 0 and p + cr >= i.total then 'paid' when p > 0 then 'partly_paid' else 'issued' end;
  update public.invoices set paid_amount = p, credited_amount = cr, status = st where id = i.id and (paid_amount, credited_amount, status) is distinct from (p, cr, st);
end $$;
create function app.refresh_bill(b uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.bills; p numeric; st text;
begin
  if pg_trigger_depth() = 0 then raise exception 'Only the rules recount a bill.'; end if;
  select * into x from public.bills where id = b for update;
  if x.id is null or x.status not in ('issued','partly_paid','paid') then return; end if;
  select coalesce(sum(amount), 0) into p from public.payments where bill_id = x.id and status = 'approved';
  st := case when p >= x.total then 'paid' when p > 0 then 'partly_paid' else 'issued' end;
  update public.bills set paid_amount = p, status = st where id = x.id and (paid_amount, status) is distinct from (p, st);
end $$;
-- An order is invoiced when issued invoices, net of credit notes, reach its total; otherwise its shipments decide.
create function app.refresh_order(so uuid) returns void language plpgsql security definer set search_path = '' as $$
declare o public.sales_orders; inv numeric; st text;
begin
  if pg_trigger_depth() = 0 then raise exception 'Only the rules recount an order.'; end if;
  select * into o from public.sales_orders where id = so for update;
  if o.id is null or o.status in ('cancelled','closed') then return; end if;
  select coalesce(sum(case kind when 'invoice' then subtotal else -subtotal end), 0) into inv from public.invoices where sales_order_id = o.id and status in ('issued','partly_paid','paid');
  st := case when inv >= o.amount then 'invoiced'
    when exists (select 1 from public.shipments where sales_order_id = o.id and archived_at is null and status in ('shipped','delivered') and complete) then 'shipped'
    when exists (select 1 from public.shipments where sales_order_id = o.id and archived_at is null and status in ('shipped','delivered')) then 'partly_shipped' else 'open' end;
  update public.sales_orders set status = st where id = o.id and status is distinct from st;
end $$;

-- Sales orders: made from an accepted quotation, once, and keep its customer, description and amount.
-- Reads the quotation the order is made from, price included, for shareholders only (0009 hides the price column from everyone else).
create function app.order_quote(qid uuid) returns public.quotations language sql security definer set search_path = '' as $$
  select q.* from public.quotations q where q.id = qid and app.is_shareholder() for update $$;
revoke execute on function app.order_quote(uuid) from public, anon;
create function app.guard_sales_order() returns trigger language plpgsql set search_path = '' as $$
declare qt public.quotations;
begin
  if tg_op = 'INSERT' then
    if new.number is not null then raise exception 'Order numbers are issued by the system.'; end if;
    qt := app.order_quote(new.quotation_id);
    if qt.id is null or qt.status <> 'accepted' then raise exception 'A sales order can only be made from an accepted quotation.'; end if;
    if qt.customer_id is null then raise exception 'Add the customer to the quotation first.'; end if;
    if exists (select 1 from public.sales_orders where quotation_id = qt.id) then raise exception 'This quotation already has a sales order.'; end if;
    new.customer_id := qt.customer_id; new.description := qt.description; new.amount := qt.price; new.status := 'open';
    new.number := app.next_number('SO', app.today()); return new;
  end if;
  if current_user <> 'authenticated' then return new; end if; -- the rules moving the status
  if (new.number, new.quotation_id, new.customer_id, new.description, new.amount) is distinct from (old.number, old.quotation_id, old.customer_id, old.description, old.amount) then
    raise exception 'An order keeps the customer, description and amount of its accepted quotation. Cancel it and work from a new quotation to change them.'; end if;
  if old.status in ('cancelled','closed') and (new.vat_rate, new.customer_po_ref, new.notes, new.status, new.archived_at) is distinct from (old.vat_rate, old.customer_po_ref, old.notes, old.status, old.archived_at) then
    raise exception 'This order is closed and cannot be changed.'; end if;
  if new.archived_at is distinct from old.archived_at and old.status <> 'cancelled' then raise exception 'Only a cancelled order can be archived.'; end if;
  if new.vat_rate <> old.vat_rate and exists (select 1 from public.invoices where sales_order_id = old.id and status not in ('draft','void')) then
    raise exception 'An invoice has been issued for this order, so its VAT rate is fixed.'; end if;
  if new.status is distinct from old.status then
    if new.status = 'cancelled' then
      if exists (select 1 from public.shipments where sales_order_id = old.id and archived_at is null) then raise exception 'A shipment exists for this order, so it cannot be cancelled.'; end if;
      if exists (select 1 from public.invoices where sales_order_id = old.id and status <> 'void' and archived_at is null) then raise exception 'This order has an invoice. Void or archive the invoice first.'; end if;
    elsif new.status = 'closed' then
      if old.status <> 'invoiced' then raise exception 'An order closes once it is fully invoiced.'; end if;
    else raise exception 'Shipped and invoiced follow the shipments and invoices recorded for the order.'; end if;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.sales_orders for each row execute function app.guard_sales_order();

-- Shipments move forward only. They do not move stock: an order has one amount, not part lines, so parts sent are recorded as stock issues against the order's quotation (0009).
-- Left for the lead to wire once 0009 is merged; no stock is moved here.
create function app.guard_shipment() returns trigger language plpgsql set search_path = '' as $$
declare st text;
begin
  if tg_op = 'INSERT' then
    if new.number is not null then raise exception 'Shipment numbers are issued by the system.'; end if;
    select status into st from public.sales_orders where id = new.sales_order_id;
    if st is null or st in ('cancelled','closed') then raise exception 'This order is cancelled or closed, so nothing more can be shipped on it.'; end if;
    new.status := 'preparing'; new.number := app.next_number('SHP', app.today()); return new;
  end if;
  if current_user <> 'authenticated' then return new; end if;
  if (new.number, new.sales_order_id) is distinct from (old.number, old.sales_order_id) then raise exception 'A shipment stays with its order and number.'; end if;
  if old.status = 'delivered' and (new.status, new.shipped_on, new.carrier, new.tracking, new.incoterm, new.complete, new.archived_at) is distinct from (old.status, old.shipped_on, old.carrier, old.tracking, old.incoterm, old.complete, old.archived_at) then
    raise exception 'A delivered shipment cannot be changed. Add a note instead.'; end if;
  if new.archived_at is distinct from old.archived_at and old.status <> 'preparing' then raise exception 'A shipment that has left stays on record.'; end if;
  if new.status is distinct from old.status and (old.status, new.status) not in (('preparing','shipped'),('shipped','delivered')) then
    raise exception 'A shipment moves forward only: preparing, shipped, delivered.'; end if;
  if new.status in ('shipped','delivered') then new.shipped_on := coalesce(new.shipped_on, app.today()); end if;
  return new;
end $$;
create trigger guard before insert or update on public.shipments for each row execute function app.guard_shipment();
create function app.after_shipment() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform app.refresh_order(new.sales_order_id); return null; end $$;
create trigger refresh after insert or update on public.shipments for each row execute function app.after_shipment();

-- Invoices and credit notes. Numbered at issue, locked once issued, voided only before any payment, corrected by a credit note.
create function app.guard_invoice() returns trigger language plpgsql set search_path = '' as $$
declare s public.settings; o public.invoices; so public.sales_orders; c public.customers; used numeric; left_over numeric;
begin
  if tg_op = 'INSERT' then
    if new.number is not null then raise exception 'Invoice numbers are issued by the system when the invoice is issued.'; end if;
    new.status := 'draft'; new.issue_date := null; new.issued_by := null; new.issued_at := null; new.paid_amount := 0; new.credited_amount := 0;
    new.void_reason := null; new.voided_by := null; new.voided_at := null;
    new.seller_address := null; new.seller_trn := null; new.seller_vat_registered := null; new.buyer_name := null; new.buyer_address := null; new.buyer_trn := null;
  else
    if current_user <> 'authenticated' then return new; end if; -- the rules recounting payments and credits
    if new.number is distinct from old.number then raise exception 'Invoice numbers are issued by the system and cannot be changed.'; end if;
    new.issue_date := old.issue_date; new.issued_by := old.issued_by; new.issued_at := old.issued_at; new.paid_amount := old.paid_amount; new.credited_amount := old.credited_amount;
    new.voided_by := old.voided_by; new.voided_at := old.voided_at; new.seller_address := old.seller_address; new.seller_trn := old.seller_trn; new.seller_vat_registered := old.seller_vat_registered;
    new.buyer_name := old.buyer_name; new.buyer_address := old.buyer_address; new.buyer_trn := old.buyer_trn;
    if old.status <> 'draft' then
      if (new.kind, new.credits_invoice_id, new.customer_id, new.sales_order_id, new.division, new.description, new.subtotal, new.vat_rate, new.supply_date, new.due_date, new.archived_at)
        is distinct from (old.kind, old.credits_invoice_id, old.customer_id, old.sales_order_id, old.division, old.description, old.subtotal, old.vat_rate, old.supply_date, old.due_date, old.archived_at) then
        raise exception 'An issued invoice cannot be changed. Void it before any payment, or raise a credit note.'; end if;
      if not (new.status = 'void' and old.status <> 'void') then new.void_reason := old.void_reason; end if;
    end if;
  end if;
  if tg_op = 'INSERT' or old.status = 'draft' then
    if new.kind = 'credit_note' then
      select * into o from public.invoices where id = new.credits_invoice_id;
      if o.id is null or o.kind <> 'invoice' or o.status not in ('issued','partly_paid','paid') then raise exception 'A credit note corrects an issued invoice. Choose one that has been issued.'; end if;
      new.customer_id := o.customer_id; new.sales_order_id := o.sales_order_id; new.vat_rate := o.vat_rate; new.division := o.division;
    elsif new.credits_invoice_id is not null then raise exception 'Only a credit note points at another invoice.';
    elsif new.sales_order_id is not null then
      select * into so from public.sales_orders where id = new.sales_order_id;
      if so.status = 'cancelled' then raise exception 'This order is cancelled.'; end if;
      new.customer_id := so.customer_id; new.vat_rate := so.vat_rate; -- the order's rate, so VAT cannot differ from what was sold
    end if;
    if new.customer_id is null then raise exception 'Choose the customer, or the sales order the invoice is for.'; end if;
    if new.due_date is not null and new.due_date < coalesce(new.issue_date, app.today()) then raise exception 'The due date cannot be before the issue date.'; end if;
  end if;
  new.vat := app.vat(new.subtotal, new.vat_rate); new.total := new.subtotal + new.vat; -- never typed
  if tg_op = 'INSERT' or new.status is not distinct from old.status then return new; end if;

  if old.status = 'draft' and new.status = 'issued' then
    select * into s from public.settings where id = 1;
    if s.vat_registered and s.company_trn is null then raise exception 'The company is set as VAT registered but its TRN is missing. Add it in People and settings before issuing a tax invoice.'; end if;
    if s.vat_registered is false and new.vat > 0 then raise exception 'The company is set as not registered for VAT, so it cannot charge VAT. Use VAT rate 0, or change the setting.'; end if;
    if new.kind = 'credit_note' then
      select * into o from public.invoices where id = new.credits_invoice_id for update;
      if o.status not in ('issued','partly_paid','paid') then raise exception 'A credit note corrects an issued invoice. Choose one that has been issued.'; end if;
      left_over := o.total - o.credited_amount - o.paid_amount;
      if new.total > left_over then raise exception 'A credit note cannot be more than what is left on the invoice (AED %).', left_over; end if;
    elsif new.sales_order_id is not null then
      select * into so from public.sales_orders where id = new.sales_order_id for update;
      if so.status = 'cancelled' then raise exception 'This order is cancelled.'; end if;
      if new.vat_rate <> so.vat_rate then raise exception 'The VAT rate must match the sales order (% per cent).', so.vat_rate; end if;
      -- compared before VAT, so rounding VAT on each invoice never leaves or adds a fils on the order
      select coalesce(sum(case kind when 'invoice' then subtotal else -subtotal end), 0) into used from public.invoices where sales_order_id = so.id and status in ('issued','partly_paid','paid') and id <> old.id;
      left_over := so.amount - used;
      if new.subtotal > left_over then raise exception 'This is more than is left to invoice on the sales order (AED % before VAT).', left_over; end if;
    end if;
    select * into c from public.customers where id = new.customer_id;
    new.issue_date := app.today(); new.supply_date := coalesce(new.supply_date, new.issue_date);
    if new.due_date is not null and new.due_date < new.issue_date then raise exception 'The due date cannot be before the issue date.'; end if;
    new.number := app.next_number(case new.kind when 'invoice' then 'INV' else 'CN' end, new.issue_date);
    new.seller_address := s.company_address; new.seller_trn := s.company_trn; new.seller_vat_registered := s.vat_registered;
    new.buyer_name := c.name; new.buyer_address := c.address; new.buyer_trn := c.trn; new.issued_by := app.me(); new.issued_at := now();
  elsif new.status = 'void' and old.status in ('issued','partly_paid','paid') then
    if old.paid_amount > 0 or exists (select 1 from public.payments where invoice_id = old.id and status = 'recorded') then raise exception 'This invoice has payments. Void the payments first, or raise a credit note instead.'; end if;
    if old.credited_amount > 0 then raise exception 'A credit note has been issued against this invoice, so it cannot be voided.'; end if;
    if exists (select 1 from public.sales_orders where id = old.sales_order_id and status = 'closed') then raise exception 'The sales order is closed, so its invoices stay as they are. Raise a credit note instead.'; end if;
    if coalesce(trim(new.void_reason), '') = '' then raise exception 'Say why the invoice is void.'; end if;
    new.voided_by := app.me(); new.voided_at := now();
  elsif new.status = 'void' and old.status = 'draft' then raise exception 'A draft has no number yet. Archive it instead of voiding it.';
  elsif old.status = 'void' then raise exception 'A void invoice stays void.';
  else raise exception 'Issue the invoice. Partly paid and paid follow the payments recorded against it.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.invoices for each row execute function app.guard_invoice();
create function app.after_invoice() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if new.kind = 'credit_note' then perform app.refresh_invoice(new.credits_invoice_id); end if;
    if new.sales_order_id is not null then perform app.refresh_order(new.sales_order_id); end if;
  end if; return null;
end $$;
create trigger refresh after update on public.invoices for each row execute function app.after_invoice();

-- Supplier bills: our number when recorded, the supplier's own number kept as typed.
create function app.guard_bill() returns trigger language plpgsql set search_path = '' as $$
declare po public.purchase_orders;
begin
  if tg_op = 'INSERT' then
    if new.number is not null then raise exception 'Bill numbers are issued by the system when the bill is recorded.'; end if;
    new.status := 'draft'; new.issued_by := null; new.issued_at := null; new.paid_amount := 0; new.void_reason := null; new.voided_by := null; new.voided_at := null;
  else
    if current_user <> 'authenticated' then return new; end if;
    if new.number is distinct from old.number then raise exception 'Bill numbers are issued by the system and cannot be changed.'; end if;
    new.issued_by := old.issued_by; new.issued_at := old.issued_at; new.paid_amount := old.paid_amount; new.voided_by := old.voided_by; new.voided_at := old.voided_at;
    if old.status <> 'draft' then
      if (new.supplier_id, new.purchase_order_id, new.supplier_ref, new.division, new.description, new.subtotal, new.vat_rate, new.bill_date, new.supply_date, new.due_date, new.archived_at)
        is distinct from (old.supplier_id, old.purchase_order_id, old.supplier_ref, old.division, old.description, old.subtotal, old.vat_rate, old.bill_date, old.supply_date, old.due_date, old.archived_at) then
        raise exception 'A recorded bill cannot be changed. Void it before any payment and record it again.'; end if;
      if not (new.status = 'void' and old.status <> 'void') then new.void_reason := old.void_reason; end if;
    end if;
  end if;
  if tg_op = 'INSERT' or old.status = 'draft' then
    if new.purchase_order_id is not null then
      select * into po from public.purchase_orders where id = new.purchase_order_id;
      if po.status in ('draft','cancelled') then raise exception 'Bills are recorded against an approved purchase order.'; end if;
      new.supplier_id := po.supplier_id;
    end if;
  end if;
  -- Bills on one purchase order never add up to more than the order, so a small approved order cannot carry a large bill past the spending limit.
  if new.purchase_order_id is not null and new.status = 'issued' and (tg_op = 'INSERT' or old.status = 'draft') then
    if (select coalesce(sum(subtotal), 0) from public.bills where purchase_order_id = new.purchase_order_id and id <> new.id and status not in ('draft','void')) + new.subtotal
       > (select amount from public.purchase_orders where id = new.purchase_order_id) then
      raise exception 'Bills on this purchase order would be more than the order amount. Record the extra as a bill without the order, which needs the spending-limit approval, or raise a new order.'; end if;
  end if;
  if tg_op = 'INSERT' or old.status = 'draft' then
    if new.supplier_id is null then raise exception 'Choose the supplier, or the purchase order the bill is for.'; end if;
    if new.due_date is not null and new.due_date < new.bill_date then raise exception 'The due date cannot be before the date on the bill.'; end if;
  end if;
  new.vat := app.vat(new.subtotal, new.vat_rate); new.total := new.subtotal + new.vat;
  if tg_op = 'INSERT' or new.status is not distinct from old.status then return new; end if;
  if old.status = 'draft' and new.status = 'issued' then
    new.number := app.next_number('BILL', app.today()); new.issued_by := app.me(); new.issued_at := now();
  elsif new.status = 'void' and old.status in ('issued','partly_paid','paid') then
    if old.paid_amount > 0 or exists (select 1 from public.payments where bill_id = old.id and status in ('submitted','approved')) then raise exception 'This bill has payments. Void or reject them first.'; end if;
    if coalesce(trim(new.void_reason), '') = '' then raise exception 'Say why the bill is void.'; end if;
    new.voided_by := app.me(); new.voided_at := now();
  elsif new.status = 'void' and old.status = 'draft' then raise exception 'A draft has no number yet. Archive it instead of voiding it.';
  elsif old.status = 'void' then raise exception 'A void bill stays void.';
  else raise exception 'Record the bill. Partly paid and paid follow the approved payments.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.bills for each row execute function app.guard_bill();

-- One approved decision covers its amount once. Same as 0005, with payments out added.
create or replace function app.check_limit(total numeric, decision uuid, used_by text, me uuid) returns void language plpgsql set search_path = '' as $$
declare lim numeric; d public.decisions; used numeric;
begin
  select spend_threshold into lim from public.settings;
  if lim is null or (total < lim and decision is null) then return; end if;
  select * into d from public.decisions where id = decision for update;
  if d.id is null or d.status <> 'approved' then
    if total < lim then return; end if;
    raise exception 'This is at or above the agreed limit. Link a decision approved by all three that covers the amount.';
  end if;
  if used_by = 'ledger' then select coalesce(sum(amount + vat), 0) into used from public.ledger where decision_id = d.id and kind = 'expense' and status in ('approved','settled') and id <> me;
  elsif used_by = 'payments' then -- `me` is the bill: the limit applies to the whole bill, not each payment, so splitting a bill into small payments does not avoid it
    select coalesce(sum(b.total), 0) into used from public.bills b where b.id <> me and exists (select 1 from public.payments p where p.bill_id = b.id and p.decision_id = d.id and p.status = 'approved');
  else select coalesce(sum(amount), 0) into used from public.purchase_orders where decision_id = d.id and status not in ('draft','cancelled') and id <> me; end if;
  if total >= lim and (d.rule <> 'all_three' or coalesce(d.amount, 0) < total) then raise exception 'This is at or above the agreed limit. Link a decision approved by all three that covers the amount.'; end if;
  if used + total > coalesce(d.amount, 0) and used > 0 then raise exception 'That decision covers AED % and AED % of it is already used, so it does not cover this amount.', coalesce(d.amount, 0), used; end if;
end $$;

-- Payments: never more than is due, locked against a second payment saved at the same moment, voided and never deleted.
-- Money in counts at once. Money out is recorded by one shareholder and approved by another, like the ledger.
create function app.guard_payment() returns trigger language plpgsql set search_path = '' as $$
declare i public.invoices; b public.bills; due numeric;
begin
  if tg_op = 'INSERT' then
    if new.number is not null then raise exception 'Payment numbers are issued by the system.'; end if;
    if new.reference is not null and regexp_replace(new.reference, '[[:space:]-]', '', 'g') ~ '[0-9]{12,}' then
      raise exception 'That looks like a bank account or card number. Use the cheque number or the bank''s transaction reference instead.'; end if;
    new.approved_by := null; new.approved_at := null; new.void_reason := null; new.voided_by := null; new.voided_at := null;
    if new.invoice_id is not null then
      new.direction := 'in'; new.status := 'recorded'; new.decision_id := null;
      select * into i from public.invoices where id = new.invoice_id for update;
      if i.id is null or i.kind <> 'invoice' or i.status not in ('issued','partly_paid') then raise exception 'Money in is recorded against an issued invoice that is not fully paid.'; end if;
      due := i.total - i.paid_amount - i.credited_amount;
    else
      new.direction := 'out'; new.status := 'submitted';
      select * into b from public.bills where id = new.bill_id for update;
      if b.id is null or b.status not in ('issued','partly_paid') then raise exception 'Money out is recorded against a recorded supplier bill that is not fully paid.'; end if;
      due := b.total - b.paid_amount - (select coalesce(sum(amount), 0) from public.payments where bill_id = b.id and status = 'submitted');
    end if;
    if new.amount > due then raise exception 'That is more than the balance due (AED %). Overpayments are not recorded.', due; end if;
    new.number := app.next_number(case new.direction when 'in' then 'RCPT' else 'PAY' end, app.today());
    return new;
  end if;
  if current_user <> 'authenticated' then return new; end if;
  if (new.number, new.direction, new.invoice_id, new.bill_id, new.amount, new.paid_on, new.method, new.reference, new.note, new.decision_id, new.archived_at)
    is distinct from (old.number, old.direction, old.invoice_id, old.bill_id, old.amount, old.paid_on, old.method, old.reference, old.note, old.decision_id, old.archived_at) then
    raise exception 'A payment cannot be changed. Void it and record it again.'; end if;
  new.approved_by := old.approved_by; new.approved_at := old.approved_at; new.voided_by := old.voided_by; new.voided_at := old.voided_at;
  if new.status is not distinct from old.status then new.void_reason := old.void_reason; return new; end if;
  if new.status = 'void' then
    if old.status in ('void','rejected') then raise exception 'This payment is already closed.'; end if;
    if coalesce(trim(new.void_reason), '') = '' then raise exception 'Say why the payment is void.'; end if;
    new.voided_by := app.me(); new.voided_at := now();
  elsif new.status in ('approved','rejected') then
    if old.status <> 'submitted' then raise exception 'Only a payment out that is waiting for approval can be approved or rejected.'; end if;
    if app.me() is not distinct from old.created_by then raise exception 'You recorded this payment, so another shareholder has to approve it.'; end if;
    if new.status = 'approved' then
      select * into b from public.bills where id = old.bill_id for update;
      if b.status not in ('issued','partly_paid') then raise exception 'The bill is void or already paid.'; end if;
      if old.amount > b.total - b.paid_amount then raise exception 'That is more than the balance due (AED %). Overpayments are not recorded.', b.total - b.paid_amount; end if;
      -- An approved purchase order already passed the spending limit, and its bills cannot exceed it. A bill without one is checked here, on its full total.
      if not exists (select 1 from public.purchase_orders where id = b.purchase_order_id and status not in ('draft','cancelled')) then perform app.check_limit(b.total, old.decision_id, 'payments', b.id); end if;
    end if;
    new.approved_by := app.me(); new.approved_at := now(); new.void_reason := old.void_reason;
  else raise exception 'A payment cannot go back to waiting or recorded.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.payments for each row execute function app.guard_payment();
create function app.after_payment() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.invoice_id is not null then perform app.refresh_invoice(new.invoice_id); else perform app.refresh_bill(new.bill_id); end if; return null;
end $$;
create trigger refresh after insert or update on public.payments for each row execute function app.after_payment();

-- Profit and loss reads one list, so a sale is counted once: approved manual entries, issued invoices net of credit notes, recorded bills.
-- Payments are cash movements against those documents and are not counted again.
create view public.pnl_lines with (security_invoker = true) as
  select 'ledger'::text source, id, kind, division, amount, entry_date from public.ledger where status in ('approved','settled') and archived_at is null
  union all select 'invoice', id, 'income', division, case kind when 'credit_note' then -subtotal else subtotal end, issue_date from public.invoices where status in ('issued','partly_paid','paid')
  union all select 'bill', id, 'expense', division, subtotal, bill_date from public.bills where status in ('issued','partly_paid','paid');
-- What customers owe us and what we owe suppliers, by how late it is. Owner-only through the tables underneath.
create view public.ageing with (security_invoker = true) as
  select x.*, case when x.late <= 0 then 'not_due' when x.late <= 30 then 'd1_30' when x.late <= 60 then 'd31_60' when x.late <= 90 then 'd61_90' else 'd90_plus' end bucket from (
    select 'receivable'::text side, i.id, i.number, c.name party, coalesce(i.due_date, i.issue_date) due, i.total - i.paid_amount - i.credited_amount balance, app.today() - coalesce(i.due_date, i.issue_date) late
      from public.invoices i join public.customers c on c.id = i.customer_id where i.kind = 'invoice' and i.status in ('issued','partly_paid')
    union all select 'payable', b.id, b.number, s.name, coalesce(b.due_date, b.bill_date), b.total - b.paid_amount, app.today() - coalesce(b.due_date, b.bill_date)
      from public.bills b join public.suppliers s on s.id = b.supplier_id where b.status in ('issued','partly_paid')
  ) x where x.balance > 0;
revoke all on public.pnl_lines, public.ageing from anon, authenticated; grant select on public.pnl_lines, public.ageing to authenticated;

revoke all on all functions in schema app from public; grant execute on all functions in schema app to authenticated;
