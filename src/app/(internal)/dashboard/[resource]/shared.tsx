import type { Q } from '@/lib/db';
import type { Resource } from '@/lib/resources';
import { label } from '@/lib/resources';
import { day, money, Status, when } from '../../parts';
import type { Opt } from '../../ui';
export async function lookups(q: Q, r: Resource) {
  const refs: Record<string, Opt[]> = {}; for (const f of r.fields) if (f.t === 'ref') refs[f.k] = (await q<{ id: string; l: string }>(`select id, ${f.ref!.label} l from public.${f.ref!.table} where archived_at is null order by 2 limit 500`)).map((x) => ({ v: x.id, l: x.l }));
  const seats = (await q<{ seat: string; display_name: string }>('select seat, display_name from members where seat is not null order by seat')).map((s) => ({ v: s.seat, l: s.display_name }));
  const people: Record<string, string> = r.cols.includes('member_id') ? Object.fromEntries((await q<{ id: string; display_name: string }>('select id, display_name from members')).map((x) => [x.id, x.display_name])) : {}; return { refs, seats, people };
}
export function cell(r: Resource, row: Record<string, unknown>, c: string, look: Awaited<ReturnType<typeof lookups>>): React.ReactNode {
  const v = row[c]; const f = r.fields.find((x) => x.k === c);
  if (c === 'due') return row.due ? day(row.due) : row.due_day || row.day_to ? `Day ${row.due_day ?? row.day_to}` : ''; if (c === 'margin') { const p = +(row.price as string), l = +(row.landed_cost as string); return p ? `${(((p - l) / p) * 100).toFixed(1)}%` : ''; } if (c === 'created_at') return when(v); if (c === 'member_id') return look.people[String(v)] ?? '';
  if (v === null || v === undefined || v === '') return ''; if (c === 'rule' || c === 'kind') return label(v); if (c === 'reference') return String(v);
  if (c === 'level' || c === 'standing') return <Status v={v} />; if (!f && /^\d{4}-\d{2}-\d{2}$/.test(String(v))) return day(v); switch (f?.t) { case 'money': return money(v); case 'date': return day(v); case 'seat': return look.seats.find((s) => s.v === v)?.l ?? String(v); case 'seats': return (v as string[]).length === 3 ? 'All three' : (v as string[]).map((x) => look.seats.find((s) => s.v === x)?.l ?? x).join(', '); case 'ref': return look.refs[c]?.find((o) => o.v === v)?.l ?? ''; case 'select': return label(v); case 'bool': return v ? 'Yes' : 'No'; default: return String(v); }
}
export const colLabel = (r: Resource, c: string) => ({ waits_for: 'Waits for', confirmation: 'Confirmation', document: 'Document', status: 'Status', due: 'Due', margin: 'Margin', code: 'No.', reference: 'Reference', kind: 'Type', part_number: 'Part number', created_at: 'Received', rule: 'Approval', member_id: 'Person' })[c] ?? r.fields.find((f) => f.k === c)?.l.replace(/ \(AED\)/, '') ?? label(c);
