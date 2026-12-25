-- Inventory and margins. Stock changes only through an append-only movement ledger, quotations take their landed cost from cost lines,
-- a low margin needs an approved decision before the quotation is sent, and staff accounts stop reading cost and price.

-- Today in Dubai, not the server's UTC date. 0011 uses it too.
create or replace function app.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Dubai')::date $$;

-- Minimum margin in per cent, before VAT. Null means no rule: the owners agree the value, the code never sets one.
alter table public.settings add column min_margin numeric(5,2) check (min_margin >= 0 and min_margin < 100);
grant update (min_margin) on public.settings to authenticated;
-- Once set, the minimum margin can go up freely. Lowering or removing it needs a decision by all three in the category Minimum margin
-- whose amount is the new value (0 to remove the rule), like the spending limit in 0005.
alter table public.decisions drop constraint decisions_category_check;
alter table public.decisions add constraint decisions_category_check check (category in ('annual_budget','capital','share_change','borrowing','new_country','major_contract','inventory','hiring','large_spend','spending_limit','min_margin','legal','payment','supplier_credit','other'));
create function app.guard_min_margin() returns trigger language plpgsql set search_path = '' as $$
declare agreed numeric;
begin
  if current_user = 'authenticated' and old.min_margin is not null and coalesce(new.min_margin, 0) < old.min_margin then
    select amount into agreed from public.decisions where category = 'min_margin' and status = 'approved' order by decided_at desc limit 1;
    if agreed is distinct from coalesce(new.min_margin, 0) then raise exception 'All three shareholders have to agree before the minimum margin goes down or is removed. Raise a decision in the category Minimum margin with the new value as the amount, 0 to remove it.'; end if;
  end if;
  return new;
end $$;
create trigger guard_min_margin before update on public.settings for each row execute function app.guard_min_margin();

-- Parts: weighted average cost (recalculated on receipts only) and the level that raises a low-stock alert. `stock` stays the on-hand figure.
alter table public.products add column avg_cost numeric(14,4) check (avg_cost >= 0), add column reorder_level int check (reorder_level >= 0);
alter table public.quotations add column decision_id uuid references public.decisions(id);

-- Fix to existing access: every member, staff included, could read products.cost and price and quotations.landed_cost and price.
-- Staff and shareholders share one database role, so money columns are taken away from that role and read through the views below,
-- which return them only to shareholders. `stock` and `avg_cost` can no longer be written by anyone directly: the ledger writes them.
revoke select, insert, update on public.products from authenticated;
grant select (id, created_at, created_by, updated_at, archived_at, sku, name, manufacturer, grade, category, oem_number, fits, spec, source_note, supplier_id, published, stock, reorder_level) on public.products to authenticated;
grant insert (sku, name, manufacturer, grade, category, oem_number, fits, spec, source_note, supplier_id, published, cost, price, reorder_level) on public.products to authenticated;
grant update (sku, name, manufacturer, grade, category, oem_number, fits, spec, source_note, supplier_id, published, cost, price, reorder_level, archived_at) on public.products to authenticated;
revoke select on public.quotations from authenticated;
grant select (id, created_at, created_by, updated_at, archived_at, number, customer_id, enquiry_id, description, lead_time, warranty, valid_until, status, decision_id) on public.quotations to authenticated;

-- Cost lines of a quotation, in AED or another currency at a stated rate. The quotation's landed cost is their total once it has any.
create table public.cost_lines (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), created_by uuid references public.members(id), updated_at timestamptz not null default now(), archived_at timestamptz,
  quotation_id uuid not null references public.quotations(id),
  kind text not null check (kind in ('goods','freight','duty','insurance','clearing','other')),
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'AED' check (currency ~ '^[A-Z]{3}$'),
  fx_rate numeric(12,6) not null default 1 check (fx_rate > 0),
  amount_aed numeric(14,2) generated always as (round(amount * fx_rate, 2)) stored,
  note text check (length(note) <= 500),
  check (currency <> 'AED' or fx_rate = 1)
);

-- Append-only stock ledger. Reasons are a fixed list with a direction each: owners rarely change them, a fixed list needs no admin screen,
-- can never be deleted while in use, and its direction is checked here. A new reason is a new migration.
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), created_by uuid references public.members(id), updated_at timestamptz not null default now(), archived_at timestamptz,
  product_id uuid not null references public.products(id),
  kind text not null check (kind in ('receipt','issue','adjustment','customer_return','supplier_return')),
  quantity int not null check (quantity <> 0),
  unit_cost numeric(14,4) check (unit_cost >= 0),
  reason text check (reason in ('opening_balance','count_up','found','count_down','damaged','lost','internal_use')),
  purchase_order_id uuid references public.purchase_orders(id),
  quotation_id uuid references public.quotations(id),
  reverses_id uuid unique references public.stock_movements(id),
  note text check (length(note) <= 2000),
  moved_on date not null default app.today(),
  stock_after int not null check (stock_after >= 0),
  avg_cost_after numeric(14,4),
  check ((kind = 'adjustment') = (reason is not null)),
  check (kind <> 'receipt' or unit_cost is not null),
  check (reverses_id is not null or case kind when 'receipt' then quantity > 0 when 'customer_return' then quantity > 0 when 'issue' then quantity < 0 when 'supplier_return' then quantity < 0
    else (reason in ('opening_balance','count_up','found')) = (quantity > 0) end)
);
create index on public.stock_movements (product_id, created_at desc); create index on public.cost_lines (quotation_id);

alter table public.cost_lines enable row level security; alter table public.stock_movements enable row level security;
revoke all on public.cost_lines, public.stock_movements from anon, authenticated;
-- Cost lines are money: shareholders only. Removing a line archives it, nothing is deleted.
grant select, insert (quotation_id, kind, amount, currency, fx_rate, note), update (kind, amount, currency, fx_rate, note, archived_at) on public.cost_lines to authenticated;
create policy read on public.cost_lines for select to authenticated using (app.is_shareholder());
create policy add on public.cost_lines for insert to authenticated with check (app.is_shareholder());
create policy edit on public.cost_lines for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder());
-- Movements: members read quantities, only shareholders record them, and nobody edits or deletes them. The unit cost is read through the view.
grant select (id, created_at, created_by, updated_at, archived_at, product_id, kind, quantity, reason, purchase_order_id, quotation_id, reverses_id, note, moved_on, stock_after) on public.stock_movements to authenticated;
grant insert (product_id, kind, quantity, unit_cost, reason, purchase_order_id, quotation_id, reverses_id, note, moved_on) on public.stock_movements to authenticated;
create policy read on public.stock_movements for select to authenticated using (app.is_member());
create policy add on public.stock_movements for insert to authenticated with check (app.is_shareholder());
do $$ declare t text; begin
  foreach t in array array['cost_lines','stock_movements'] loop
    execute format('create trigger a_stamp before insert or update on public.%I for each row execute function app.stamp()', t);
    execute format('create trigger z_audit after insert or update on public.%I for each row execute function app.audit()', t);
  end loop;
end $$;

-- A movement sets its own sign from its kind, checks it against stock on hand and moves stock and the average cost in the same step.
-- Weighted average (as Odoo AVCO): only a receipt, or the reversal of one, changes it: (stock x average + quantity x unit cost) / new stock.
create function app.guard_movement() returns trigger language plpgsql security definer set search_path = '' as $$
declare p public.products; o public.stock_movements; st text; dir int; n int; avg numeric;
begin
  if tg_op <> 'INSERT' then raise exception 'A stock movement cannot be changed or removed. Open it and reverse it instead.'; end if;
  select * into p from public.products where id = new.product_id for update;
  if p.id is null then raise exception 'Choose a part.'; end if;
  new.moved_on := coalesce(new.moved_on, app.today());
  if new.moved_on > app.today() then raise exception 'A movement cannot be dated in the future.'; end if;
  if new.reverses_id is not null then
    select * into o from public.stock_movements where id = new.reverses_id;
    if o.id is null or o.product_id <> new.product_id then raise exception 'That movement is not for this part.'; end if;
    if o.reverses_id is not null then raise exception 'A reversal cannot be reversed. Record a new movement instead.'; end if;
    if exists (select 1 from public.stock_movements where reverses_id = o.id) then raise exception 'This movement has already been reversed.'; end if;
    if coalesce(trim(new.note), '') = '' then raise exception 'Say why the movement is reversed.'; end if;
    new.kind := o.kind; new.quantity := -o.quantity; new.unit_cost := o.unit_cost; new.reason := o.reason; new.purchase_order_id := o.purchase_order_id; new.quotation_id := o.quotation_id;
  else
    if coalesce(new.quantity, 0) = 0 then raise exception 'Enter a quantity other than zero.'; end if;
    if new.kind = 'adjustment' then
      if new.reason is null then raise exception 'An adjustment needs a reason.'; end if;
      if new.reason not in ('opening_balance','count_up','found','count_down','damaged','lost','internal_use') then raise exception 'Choose a reason from the list.'; end if;
      dir := case when new.reason in ('opening_balance','count_up','found') then 1 else -1 end;
    else
      new.reason := null; dir := case when new.kind in ('receipt','customer_return') then 1 else -1 end;
    end if;
    new.quantity := dir * abs(new.quantity);
    if new.kind = 'receipt' then
      if new.unit_cost is null then raise exception 'A receipt needs the unit cost.'; end if;
      if new.purchase_order_id is not null then
        select status into st from public.purchase_orders where id = new.purchase_order_id;
        if st is null or st not in ('approved','ordered','received') then raise exception 'Stock can be received only against an approved, ordered or received purchase order.'; end if;
      end if;
    else
      new.unit_cost := p.avg_cost; -- goods leave or come back at the current average
      if new.kind = 'supplier_return' and new.purchase_order_id is not null and not exists (select 1 from public.purchase_orders where id = new.purchase_order_id and status not in ('draft','cancelled')) then
        raise exception 'That purchase order was never approved.'; end if;
      if new.kind = 'issue' and new.quotation_id is not null and not exists (select 1 from public.quotations where id = new.quotation_id and status = 'accepted') then
        raise exception 'Stock can be issued only against an accepted quotation.'; end if;
    end if;
  end if;
  n := p.stock + new.quantity;
  if n < 0 then raise exception 'Only % in stock, so % cannot go out.', p.stock, abs(new.quantity); end if;
  avg := p.avg_cost;
  if new.kind = 'receipt' and n > 0 then
    avg := case when p.avg_cost is null then new.unit_cost else round(greatest(p.stock * p.avg_cost + new.quantity * new.unit_cost, 0) / n, 4) end;
  end if;
  update public.products set stock = n, avg_cost = avg where id = p.id;
  new.stock_after := n; new.avg_cost_after := avg;
  return new;
end $$;
create trigger guard before insert or update or delete on public.stock_movements for each row execute function app.guard_movement();

-- Cost lines belong to one draft quotation. Once it is sent they are frozen like its price.
create function app.guard_cost_line() returns trigger language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  if tg_op = 'UPDATE' and new.quotation_id <> old.quotation_id then raise exception 'A cost line stays with its quotation.'; end if;
  select status into st from public.quotations where id = new.quotation_id for update;
  if st is distinct from 'draft' then raise exception 'This quotation has been sent, so its costs are frozen. Make a new quotation to change them.'; end if;
  return new;
end $$;
create trigger guard before insert or update on public.cost_lines for each row execute function app.guard_cost_line();
create function app.sum_cost_lines() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.quotations set landed_cost = (select coalesce(sum(amount_aed), 0) from public.cost_lines where quotation_id = new.quotation_id and archived_at is null) where id = new.quotation_id;
  return null;
end $$;
create trigger sum_lines after insert or update on public.cost_lines for each row execute function app.sum_cost_lines();

-- Quotations start as drafts. With cost lines the landed cost is always their total, whatever is typed. Below the minimum margin a quotation needs an approved decision
-- before it is sent. After that its price, cost and decision are frozen, and it never goes back to draft.
create function app.guard_quotation() returns trigger language plpgsql security definer set search_path = '' as $$
declare has boolean; total numeric; lim numeric; m numeric;
begin
  if tg_op = 'INSERT' then new.status := 'draft'; return new; end if;
  select count(*) filter (where archived_at is null) > 0, coalesce(sum(amount_aed) filter (where archived_at is null), 0) into has, total from public.cost_lines where quotation_id = old.id;
  if has then new.landed_cost := total; end if; -- typed figures give way to the lines, even from a form opened before a line was added
  if old.status <> 'draft' and (new.price, new.landed_cost, new.decision_id) is distinct from (old.price, old.landed_cost, old.decision_id) then
    raise exception 'This quotation has been sent, so its price and costs are frozen. Make a new quotation to change them.'; end if;
  if new.status is distinct from old.status then
    if new.status = 'draft' then raise exception 'A sent quotation cannot go back to draft. Make a new quotation instead.'; end if;
    if old.status = 'draft' and new.status = 'accepted' then raise exception 'Send the quotation before marking it accepted.'; end if;
    -- The allowed moves, so a low margin cannot reach accepted by a side route (draft, expired or declined, then accepted).
    if not (old.status, new.status) in (('draft','sent'),('draft','declined'),('draft','expired'),('sent','accepted'),('sent','declined'),('sent','expired'),('expired','sent')) then
      raise exception 'A quotation cannot move from % to %.', old.status, new.status; end if;
    if new.status = 'sent' then
      select min_margin into lim from public.settings; m := round((new.price - new.landed_cost) / new.price * 100, 2);
      if lim is not null and m < lim and (not exists (select 1 from public.decisions where id = new.decision_id and status = 'approved')
        or exists (select 1 from public.quotations where decision_id = new.decision_id and id <> new.id and status <> 'draft')) then
        raise exception 'The margin is % per cent, below the agreed minimum of % per cent. Link an approved decision for this quotation, one not used by another quotation, before sending it.', m, lim; end if;
    end if;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.quotations for each row execute function app.guard_quotation();

-- Read views. Members see the same rows as the tables; money columns are filled only for shareholders.
create view public.products_read with (security_barrier = true) as
select p.id, p.created_at, p.created_by, p.updated_at, p.archived_at, p.sku, p.name, p.manufacturer, p.grade, p.category, p.oem_number, p.fits, p.spec, p.source_note, p.supplier_id, p.published,
  p.stock, p.reorder_level, (p.reorder_level is not null and p.stock <= p.reorder_level) as low,
  case when x.s then p.cost end as cost, case when x.s then p.price end as price, case when x.s then p.avg_cost end as avg_cost, case when x.s then round(p.stock * p.avg_cost, 2) end as stock_value
from public.products p cross join lateral (select app.is_shareholder() s) x where app.is_member();
create view public.quotations_read with (security_barrier = true) as
select q.id, q.created_at, q.created_by, q.updated_at, q.archived_at, q.number, q.customer_id, q.enquiry_id, q.description, q.lead_time, q.warranty, q.valid_until, q.status, q.decision_id,
  exists (select 1 from public.cost_lines c where c.quotation_id = q.id) as costed,
  case when x.s then q.landed_cost end as landed_cost, case when x.s then q.price end as price, case when x.s then q.price - q.landed_cost end as profit,
  case when x.s then round((q.price - q.landed_cost) / q.price * 100, 1) end as margin_pct,
  case when x.s and q.landed_cost > 0 then round((q.price - q.landed_cost) / q.landed_cost * 100, 1) end as markup_pct,
  case when x.s then (select min_margin from public.settings) is not null and (q.price - q.landed_cost) / q.price * 100 < (select min_margin from public.settings) end as below_min
from public.quotations q cross join lateral (select app.is_shareholder() s) x where app.is_member();
create view public.stock_movements_read with (security_barrier = true) as
select m.id, m.created_at, m.created_by, m.updated_at, m.archived_at, m.product_id, p.name || ' (' || p.sku || ')' as product_name, m.kind, m.quantity, m.reason, m.purchase_order_id, m.quotation_id,
  m.reverses_id, (select r.id from public.stock_movements r where r.reverses_id = m.id) as reversed_by, m.note, m.moved_on, m.stock_after,
  case when x.s then m.unit_cost end as unit_cost, case when x.s then m.avg_cost_after end as avg_cost_after
from public.stock_movements m join public.products p on p.id = m.product_id cross join lateral (select app.is_shareholder() s) x where app.is_member();
-- Owner-only margins: before VAT. Margin = profit / price, markup = profit / cost. Totals are weighted by revenue, never an average of percentages.
create view public.product_margins with (security_barrier = true) as
select p.id, p.sku, p.name, p.stock, p.reorder_level, p.avg_cost, p.price, p.price - p.avg_cost as unit_profit,
  case when p.price > 0 then round((p.price - p.avg_cost) / p.price * 100, 1) end as margin_pct,
  case when p.avg_cost > 0 then round((p.price - p.avg_cost) / p.avg_cost * 100, 1) end as markup_pct, round(p.stock * p.avg_cost, 2) as stock_value
from public.products p where p.archived_at is null and app.is_shareholder();
create view public.margin_summary with (security_barrier = true) as
select count(*) filter (where q.status = 'accepted')::int as won,
  coalesce(sum(q.price) filter (where q.status = 'accepted'), 0) as revenue, coalesce(sum(q.landed_cost) filter (where q.status = 'accepted'), 0) as cost,
  coalesce(sum(q.price - q.landed_cost) filter (where q.status = 'accepted'), 0) as profit,
  round(sum(q.price - q.landed_cost) filter (where q.status = 'accepted') / nullif(sum(q.price) filter (where q.status = 'accepted'), 0) * 100, 1) as margin_pct,
  round(sum(q.price - q.landed_cost) filter (where q.status = 'accepted') / nullif(sum(q.landed_cost) filter (where q.status = 'accepted'), 0) * 100, 1) as markup_pct,
  count(*) filter (where q.status <> 'draft')::int as quoted,
  round(sum(q.price - q.landed_cost) filter (where q.status <> 'draft') / nullif(sum(q.price) filter (where q.status <> 'draft'), 0) * 100, 1) as quoted_margin_pct,
  round(count(*) filter (where q.status = 'accepted') * 100.0 / nullif(count(*) filter (where q.status in ('accepted','declined','expired')), 0), 1) as win_rate,
  count(*) filter (where q.status = 'draft' and (q.price - q.landed_cost) / q.price * 100 < (select min_margin from public.settings))::int as drafts_below_min,
  (select coalesce(round(sum(p.stock * p.avg_cost), 2), 0) from public.products p where p.archived_at is null) as stock_value,
  (select min_margin from public.settings) as min_margin
from public.quotations q where q.archived_at is null having app.is_shareholder();
revoke all on public.products_read, public.quotations_read, public.stock_movements_read, public.product_margins, public.margin_summary from anon, authenticated;
grant select on public.products_read, public.quotations_read, public.stock_movements_read, public.product_margins, public.margin_summary to authenticated;

-- Stock already on hand becomes an opening balance, so the ledger adds up to the stock figure. Its average starts at the typed cost.
do $$ declare r record; begin
  for r in select id, stock from public.products where stock > 0 loop
    update public.products set stock = 0, avg_cost = cost where id = r.id;
    insert into public.stock_movements (product_id, kind, quantity, reason, note) values (r.id, 'adjustment', r.stock, 'opening_balance', 'Stock on hand when the movement ledger started.');
  end loop;
end $$;

revoke all on all functions in schema app from public; grant execute on all functions in schema app to authenticated;
