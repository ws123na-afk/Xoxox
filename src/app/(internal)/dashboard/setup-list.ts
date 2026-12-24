import type { Q } from '@/lib/db';
import { SETUP_DUE } from './data';
export type SetupItem = { id: string; code: string | null; title: string; area: string; owners: string[]; priority: string; status: string; due: string | null; day_from: number | null; day_to: number | null; estimated_cost: string | null; actual_cost: string | null; blocked_reason: string | null; next_action: string | null; waits: string | null; renews_on: string | null; expires_on: string | null };
export const setupItems = (q: Q) => q<SetupItem>(`select t.*, ${SETUP_DUE}::text due, app.setup_open_deps(t.id) waits from setup_items t order by coalesce(t.day_to, 999), t.code`);
export const seatNames = async (q: Q) => Object.fromEntries((await q<{ seat: string; n: string }>('select seat, display_name n from members where seat is not null')).map((s) => [s.seat, s.n])) as Record<string, string>;
export const owners = (o: string[], n: Record<string, string>) => (o.length === 3 ? 'All three' : o.map((x) => n[x] ?? x).join(', '));
export const closed = (i: { status: string }) => i.status === 'completed' || i.status === 'not_required';
/** Share of required items that are confirmed. Items agreed as not required do not count either way. */
export const ready = (l: SetupItem[]) => { const need = l.filter((i) => i.status !== 'not_required'); const done = need.filter((i) => i.status === 'completed').length; return { done, need: need.length, pct: need.length ? Math.floor((done / need.length) * 100) : 0 }; };
