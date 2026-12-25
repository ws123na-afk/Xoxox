import type { Q } from '@/lib/db';
export type Settings = { launch_date: string | null; setup_starts: string | null; spend_threshold: string | null };
export const DUE = "coalesce(t.due_date, (select launch_date from settings) + t.due_day - 1)";
/** Deadline of a setup item: an exact date, or its day on the 30-day roadmap. */
export const SETUP_DUE = "coalesce(t.due_date, (select setup_starts from settings) + t.day_to - 1)";
export const settings = async (q: Q) => (await q<Settings>('select launch_date, setup_starts, spend_threshold from settings'))[0];
/** Approved and settled entries, issued invoices net of credit notes, and recorded supplier bills, all before VAT (view pnl_lines in 0011). */
export const pnl = (q: Q, from: string, to: string) => q<{ division: string; income: string; expense: string }>("select division, coalesce(sum(amount) filter (where kind='income'),0)::text income, coalesce(sum(amount) filter (where kind='expense'),0)::text expense from pnl_lines where entry_date between $1 and $2 group by division order by division", [from, to]);
export type Item = { d: string; what: string; type: string; href: string };
/** Every dated item in the company, in one list. */
export const agenda = (q: Q, from: string, to: string) => q<Item>(`select * from (
  select ${DUE}::text d, coalesce(t.code||' ','')||t.title what, 'Task' "type", '/dashboard/tasks/'||t.id href from tasks t where t.status not in ('completed','cancelled') and t.archived_at is null
  union all select ${SETUP_DUE}::text, coalesce(t.code||' ','')||t.title, 'Setup', '/dashboard/setup/'||t.id from setup_items t where t.status not in ('completed','not_required')
  union all select least(renews_on, expires_on)::text, title, case when renews_on is not null and renews_on <= coalesce(expires_on, renews_on) then 'Renewal due' else 'Expires' end, '/dashboard/setup/'||id from setup_items where status <> 'not_required'
  union all select closes_on::text, title, 'Vote closes', '/dashboard/decisions/'||id from decisions where status='open'
  union all select next_follow_up::text, title, 'Follow-up', '/dashboard/opportunities/'||id from opportunities where stage not in ('won','lost') and archived_at is null
  union all select renews_on::text, product, 'Subscription renews', '/dashboard/subscriptions/'||id from subscriptions where status in ('trial','active') and archived_at is null
  union all select expires_on::text, title, 'Expires', '/dashboard/compliance/'||id from compliance where archived_at is null
  union all select (expires_on - remind_days)::text, 'Renew '||title, 'Reminder', '/dashboard/compliance/'||id from compliance where archived_at is null and expires_on >= (now() at time zone 'Asia/Dubai')::date
  union all select due_date::text, description, case kind when 'income' then 'Payment expected' else 'Payment due' end, '/dashboard/ledger/'||id from ledger where status in ('submitted','approved') and archived_at is null
  union all select due_date::text, name, 'Project', '/dashboard/projects/'||id from projects where status not in ('delivered','cancelled') and archived_at is null
  union all select expected_on::text, number, 'Delivery expected', '/dashboard/purchase-orders/'||id from purchase_orders where status in ('approved','ordered')
  union all select valid_until::text, number, 'Quotation expires', '/dashboard/quotations/'||id from quotations where status='sent' and archived_at is null
  union all select ends::text, title, 'Agreement ends', '/dashboard/agreements/'||id from agreement_list where status='signed' and archived_at is null and standing <> 'ended'
  union all select notice::text, title, 'Notice deadline', '/dashboard/agreements/'||id from agreement_list where status='signed' and archived_at is null and standing <> 'ended'
  union all select (least(notice, ends) - remind_days)::text, 'Decide on '||title, 'Reminder', '/dashboard/agreements/'||id from agreement_list where status='signed' and archived_at is null and least(notice, ends) >= (now() at time zone 'Asia/Dubai')::date
  union all select held_on::text, title, 'Meeting', '/dashboard/meetings/'||id from meetings) x where d between $1 and $2 order by d, "type"`, [from, to]);
