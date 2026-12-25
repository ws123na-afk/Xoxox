'use server';
import { revalidatePath } from 'next/cache';
import { asMember } from '@/lib/auth';
import { friendly } from '@/lib/db';
import { COST_KINDS } from '@/lib/resources';
import type { State } from '../actions';

const ID = /^[0-9a-f-]{36}$/; const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
async function run(fn: () => Promise<void>, ok: string): Promise<State> { try { await fn(); } catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; } revalidatePath('/dashboard', 'layout'); return { ok }; }

/** Adds a cost line to a draft quotation. The database recalculates the landed cost and refuses a sent quotation. */
export async function costLineAction(quotation: string, _: State, fd: FormData): Promise<State> {
  const kind = String(fd.get('kind') ?? ''), amount = String(fd.get('amount') ?? '').replace(/,/g, '').trim(), cur = String(fd.get('currency') ?? 'AED').trim().toUpperCase() || 'AED', rate = String(fd.get('fx_rate') ?? '1').trim() || '1', note = String(fd.get('note') ?? '').trim().slice(0, 500);
  if (!ID.test(quotation)) return { error: 'Unknown record.' }; if (!(COST_KINDS as readonly string[]).includes(kind)) return { error: 'Choose what the cost is for.' };
  if (!AMOUNT.test(amount)) return { error: 'Enter the amount like 1500 or 1500.50.' }; if (!/^[A-Z]{3}$/.test(cur)) return { error: 'Enter the currency as three letters, such as USD.' };
  if (!/^\d{1,6}(\.\d{1,6})?$/.test(rate) || !(+rate > 0)) return { error: 'Enter the rate as a number above zero.' }; if (cur === 'AED' && +rate !== 1) return { error: 'An amount in AED has a rate of 1.' };
  return run(() => asMember(async (q) => { await q('insert into public.cost_lines (quotation_id, kind, amount, currency, fx_rate, note) values ($1,$2,$3,$4,$5,$6)', [quotation, kind, amount, cur, rate, note || null]); }), 'Cost line added.');
}
export async function removeCostLineAction(line: string): Promise<State> {
  if (!ID.test(line)) return { error: 'Unknown record.' };
  return run(() => asMember(async (q) => { if (!(await q('update public.cost_lines set archived_at=now() where id=$1 and archived_at is null returning id', [line])).length) throw { code: '42501' }; }), 'Removed.');
}
/** Records the opposite movement. The database copies the quantity and cost from the original and allows one reversal only. */
export async function reverseMovementAction(id: string, _: State, fd: FormData): Promise<State> {
  const note = String(fd.get('note') ?? '').trim().slice(0, 2000); if (!ID.test(id)) return { error: 'Unknown record.' }; if (!note) return { error: 'Say why the movement is reversed.' };
  return run(() => asMember(async (q) => { if (!(await q('insert into public.stock_movements (product_id, kind, quantity, reverses_id, note) select product_id, kind, 1, id, $2 from public.stock_movements where id=$1 returning id', [id, note])).length) throw { code: '42501' }; }), 'Reversed. Stock is back to what it was before.');
}
/** The minimum margin is an owners' decision. Every change is written to the history. */
export async function minMarginAction(_: State, fd: FormData): Promise<State> {
  const v = String(fd.get('min_margin') ?? '').trim(); if (v && !/^\d{1,2}(\.\d{1,2})?$/.test(v)) return { error: 'Enter a percentage below 100, such as 15.' };
  return run(() => asMember(async (q) => { if (!(await q('update public.settings set min_margin=$1 where id=1 returning id', [v || null])).length) throw { code: '42501' }; }), v ? 'Saved.' : 'Cleared. No minimum applies.');
}
