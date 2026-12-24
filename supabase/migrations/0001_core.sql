-- OMNEX platform: core schema. Access is denied by default; every table has row-level security.
create schema if not exists app;
grant usage on schema app to authenticated;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  seat text unique check (seat in ('A','B','C')),            -- the three member seats
  role text not null default 'staff' check (role in ('shareholder','staff')),
  display_name text not null, scope text, backup_seat text check (backup_seat in ('A','B','C')),
  active boolean not null default true, created_at timestamptz not null default now(),
  check ((role = 'shareholder') = (seat is not null))
);

create function app.me() returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.members where user_id = auth.uid() and active $$;
create function app.my_seat() returns text language sql stable security definer set search_path = '' as
$$ select seat from public.members where user_id = auth.uid() and active $$;
create function app.is_member() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where user_id = auth.uid() and active) $$;
create function app.is_shareholder() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where user_id = auth.uid() and active and role = 'shareholder') $$;
revoke all on all functions in schema app from public; grant execute on all functions in schema app to authenticated;

-- One row of company settings. Null means "not agreed yet"; the dashboard says so instead of guessing.
create table public.settings (
  id int primary key default 1 check (id = 1), launch_date date, spend_threshold numeric(14,2) check (spend_threshold > 0),
  updated_at timestamptz not null default now(), updated_by uuid references public.members(id)
);

create table public.decisions (
  title text not null, detail text not null,
  category text not null check (category in ('annual_budget','capital','share_change','borrowing','new_country','major_contract','inventory','hiring','large_spend','legal','payment','supplier_credit','other')),
  rule text not null default 'all_three' check (rule in ('all_three','one_other')),
  amount numeric(14,2) check (amount >= 0), closes_on date,
  status text not null default 'open' check (status in ('open','approved','rejected','withdrawn')), decided_at timestamptz
);
create table public.phases (code text not null, title text not null, deliverables text not null, gate text not null, sort int not null default 0, status text not null default 'not_started' check (status in ('not_started','in_progress','gate_review','passed')));
create table public.tasks (
  code text unique, title text not null, owners text[] not null check (cardinality(owners) > 0 and owners <@ array['A','B','C']), backup text check (backup in ('A','B','C')),
  priority text not null default 'P1' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'not_started' check (status in ('not_started','in_progress','waiting','blocked','review','completed','cancelled')),
  due_day int check (due_day > 0), due_date date, description text, evidence text,
  blocked_reason text, next_action text, responsible text check (responsible in ('A','B','C')),
  submitted_by uuid references public.members(id), verified_by uuid references public.members(id), completed_at timestamptz
);
create table public.contributions (seat text not null check (seat in ('A','B','C')), amount numeric(14,2) not null check (amount > 0), kind text not null check (kind in ('cash','asset','expense_paid')), contributed_on date not null default current_date, note text, status text not null default 'submitted' check (status in ('submitted','confirmed','rejected')), confirmed_by uuid references public.members(id));
create table public.ledger (
  kind text not null check (kind in ('income','expense')),
  division text not null check (division in ('technology','automotive','industrial','connect','commerce','global','shared')),
  category text not null check (category in ('sales','subscription','commission','direct_cost','freight_duty','licence_legal','marketing','software_hosting','travel','salary','bank','other')),
  description text not null, amount numeric(14,2) not null check (amount > 0), vat numeric(14,2) not null default 0 check (vat >= 0), entry_date date not null default current_date, due_date date, counterparty text,
  status text not null default 'submitted' check (status in ('submitted','approved','rejected','settled')),
  decision_id uuid, approved_by uuid references public.members(id), approved_at timestamptz
);
create table public.customers (name text not null, sector text, country text, contact_name text, email text, phone text, status text not null default 'prospect' check (status in ('prospect','active','on_hold','closed')), credit_note text, notes text);
create table public.opportunities (title text not null, customer_id uuid, division text not null, value numeric(14,2) check (value >= 0), stage text not null default 'new' check (stage in ('new','contacted','quoted','negotiation','won','lost')), owner text not null check (owner in ('A','B','C')), next_follow_up date, notes text);
create table public.suppliers (name text not null, country text, brands text, categories text, contact_name text, email text, phone text, verification text not null default 'unverified' check (verification in ('unverified','in_review','verified','rejected')), evidence text, terms text, warranty text, verified_by uuid references public.members(id));
create table public.products (sku text unique not null, name text not null, manufacturer text not null, grade text not null check (grade in ('genuine','OEM','aftermarket')), category text not null, oem_number text not null, fits text, spec text, source_note text, cost numeric(14,2) check (cost >= 0), price numeric(14,2) check (price >= 0), stock int not null default 0 check (stock >= 0), supplier_id uuid, published boolean not null default false);
create table public.enquiries (reference text unique, kind text not null, name text not null, email text not null, company text, phone text, country text, category text, make text, model text, part_number text, vin text, quantity text, message text, locale text not null default 'en', status text not null default 'new' check (status in ('new','in_progress','quoted','closed','spam')), owner text check (owner in ('A','B','C')), internal_note text, ip_hash text);
create table public.quotations (number text unique not null, customer_id uuid, enquiry_id uuid, description text not null, landed_cost numeric(14,2) not null check (landed_cost >= 0), price numeric(14,2) not null check (price > 0), lead_time text, warranty text, valid_until date not null, status text not null default 'draft' check (status in ('draft','sent','accepted','expired','declined')));
create table public.purchase_orders (number text unique not null, supplier_id uuid not null, quotation_id uuid, description text not null, amount numeric(14,2) not null check (amount > 0), expected_on date, inspection text, status text not null default 'draft' check (status in ('draft','approved','ordered','received','inspected','delivered','cancelled')), approved_by uuid references public.members(id));
create table public.projects (name text not null, customer_id uuid, kind text not null check (kind in ('internal','website','app','software','integration')), milestone text, due_date date, value numeric(14,2) check (value >= 0), owner text not null check (owner in ('A','B','C')), status text not null default 'planned' check (status in ('planned','active','waiting','delivered','cancelled')), notes text);
create table public.subscriptions (customer_id uuid not null, product text not null check (product in ('Tyre Pulse','EasyVoiceQuote','LoadPulse','ANUM360 OS')), monthly_fee numeric(14,2) not null check (monthly_fee >= 0), starts_on date not null, renews_on date not null, status text not null default 'trial' check (status in ('trial','active','paused','ended')), notes text);
create table public.campaigns (name text not null, channel text not null check (channel in ('email','linkedin','whatsapp','exhibition','google','meta','referral')), budget numeric(14,2) check (budget >= 0), spent numeric(14,2) not null default 0 check (spent >= 0), leads int not null default 0 check (leads >= 0), starts_on date, ends_on date, status text not null default 'planned' check (status in ('planned','running','finished')), notes text);
create table public.compliance (title text not null, authority text, kind text not null check (kind in ('licence','tax','customs','telecom','insurance','contract','visa','other')), expires_on date, remind_days int not null default 30 check (remind_days between 1 and 365), owner text not null default 'C' check (owner in ('A','B','C')), status text not null default 'to_confirm' check (status in ('to_confirm','in_progress','valid','expired')), notes text);
create table public.meetings (title text not null, held_on date not null, kind text not null check (kind in ('weekly','monthly_finance','shareholder','other')), attendees text, minutes text not null, actions text);
create table public.files (name text not null, mime text not null, size int not null check (size > 0 and size <= 10485760), path text unique not null, folder text not null default 'general' check (folder in ('corporate','commercial','operational','general','enquiry')), enquiry_id uuid);
create table public.risks (title text not null, control text not null, level text not null default 'medium' check (level in ('low','medium','high')), owner text check (owner in ('A','B','C')), status text not null default 'open' check (status in ('open','controlled','closed')));

-- Append-only history. Written by trigger only.
create table public.audit_log (id bigint generated always as identity primary key, at timestamptz not null default now(), member_id uuid, table_name text not null, row_id uuid, action text not null, changes jsonb);

create function app.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end; n jsonb := to_jsonb(new); d jsonb;
begin
  select jsonb_object_agg(k, case when tg_op = 'INSERT' then n->k else jsonb_build_array(o->k, n->k) end) into d
  from jsonb_object_keys(n) k where k not in ('updated_at','ip_hash') and n->k is distinct from o->k and not (tg_op = 'INSERT' and n->k = 'null'::jsonb);
  if d is not null then insert into public.audit_log(member_id, table_name, row_id, action, changes) values (app.me(), tg_table_name, (n->>'id')::uuid, lower(tg_op), d); end if;
  return null;
end $$;
-- Authorship cannot be supplied or changed by the client.
create function app.stamp() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.created_by := app.me(); new.created_at := now(); new.archived_at := null;
  else new.id := old.id; new.created_by := old.created_by; new.created_at := old.created_at; end if;
  new.updated_at := now(); return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['decisions','phases','tasks','contributions','ledger','customers','opportunities','suppliers','products','enquiries','quotations','purchase_orders','projects','subscriptions','campaigns','compliance','meetings','files','risks'] loop
    execute format('alter table public.%I add column id uuid primary key default gen_random_uuid(), add column created_at timestamptz not null default now(), add column created_by uuid references public.members(id), add column updated_at timestamptz not null default now(), add column archived_at timestamptz', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy read on public.%I for select to authenticated using (app.is_member())', t);
    execute format('create policy add on public.%I for insert to authenticated with check (app.is_shareholder())', t);
    execute format('create policy edit on public.%I for update to authenticated using (app.is_shareholder()) with check (app.is_shareholder())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);   -- no delete: rows are archived, never erased
    execute format('create trigger a_stamp before insert or update on public.%I for each row execute function app.stamp()', t);
    execute format('create trigger z_audit after insert or update on public.%I for each row execute function app.audit()', t);
  end loop;
end $$;

create table public.votes (
  id uuid primary key default gen_random_uuid(), decision_id uuid not null references public.decisions(id), member_id uuid not null default app.me() references public.members(id),
  choice text not null check (choice in ('approve','reject')), comment text, created_at timestamptz not null default now(), unique (decision_id, member_id)
);
create table public.task_dependencies (task_id uuid not null references public.tasks(id), depends_on uuid not null references public.tasks(id), primary key (task_id, depends_on), check (task_id <> depends_on));
create table public.comments (id uuid primary key default gen_random_uuid(), table_name text not null check (table_name in ('tasks','decisions','ledger')), row_id uuid not null, member_id uuid not null default app.me() references public.members(id), body text not null check (length(body) between 1 and 4000), created_at timestamptz not null default now());

alter table public.ledger add foreign key (decision_id) references public.decisions(id);
alter table public.opportunities add foreign key (customer_id) references public.customers(id);
alter table public.quotations add foreign key (customer_id) references public.customers(id), add foreign key (enquiry_id) references public.enquiries(id);
alter table public.purchase_orders add foreign key (supplier_id) references public.suppliers(id), add foreign key (quotation_id) references public.quotations(id);
alter table public.projects add foreign key (customer_id) references public.customers(id);
alter table public.subscriptions add foreign key (customer_id) references public.customers(id);
alter table public.products add foreign key (supplier_id) references public.suppliers(id);
alter table public.files add foreign key (enquiry_id) references public.enquiries(id);

alter table public.members enable row level security; alter table public.settings enable row level security; alter table public.votes enable row level security;
alter table public.task_dependencies enable row level security; alter table public.comments enable row level security; alter table public.audit_log enable row level security;
revoke all on public.members, public.settings, public.votes, public.task_dependencies, public.comments, public.audit_log from anon, authenticated;
grant select on public.members, public.settings, public.votes, public.task_dependencies, public.comments, public.audit_log to authenticated;
grant insert on public.votes, public.comments, public.task_dependencies to authenticated;
grant update (launch_date, spend_threshold) on public.settings to authenticated;
create policy read on public.members for select to authenticated using (app.is_member());
create policy read on public.settings for select to authenticated using (app.is_member());
create policy edit on public.settings for update to authenticated using (app.is_shareholder());
create policy read on public.votes for select to authenticated using (app.is_member());
create policy own on public.votes for insert to authenticated with check (app.is_shareholder() and member_id = app.me());
create policy read on public.comments for select to authenticated using (app.is_member());
create policy own on public.comments for insert to authenticated with check (app.is_member() and member_id = app.me());
create policy read on public.task_dependencies for select to authenticated using (app.is_member());
create policy add on public.task_dependencies for insert to authenticated with check (app.is_shareholder());
create policy read on public.audit_log for select to authenticated using (app.is_member());

create index on public.tasks (status); create index on public.ledger (entry_date); create index on public.enquiries (created_at desc); create index on public.enquiries (ip_hash, created_at);
create index on public.audit_log (at desc); create index on public.comments (table_name, row_id); create index on public.votes (decision_id);

-- Public catalogue: published rows only, no cost, price or stock.
create view public.catalogue as select id, name, oem_number, manufacturer, grade, category, fits, spec from public.products where published and archived_at is null;
revoke all on public.catalogue from anon, authenticated; grant select on public.catalogue to anon, authenticated;
