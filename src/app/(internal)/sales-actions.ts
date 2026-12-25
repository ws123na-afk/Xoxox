'use server';
import { revalidatePath } from 'next/cache';
import { asMember } from '@/lib/auth';
import { friendly } from '@/lib/db';
import type { State } from './actions';

const ID = /^[0-9a-f-]{36}$/; const TABLE: Record<string, string> = { invoices: 'invoices', bills: 'bills', payments: 'payments' };
async function run(fn: () => Promise<void>, ok: string): Promise<State> { try { await fn(); } catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; } revalidatePath('/dashboard', 'layout'); return { ok }; }

/** Void an invoice, credit note, bill or payment. The database decides whether it may be voided and records who and when. */
export async function voidAction(slug: string, id: string, _: State, fd: FormData): Promise<State> {
  const t = TABLE[slug]; const reason = String(fd.get('reason') ?? '').trim().slice(0, 1000); if (!t || !ID.test(id)) return { error: 'Unknown record.' }; if (!reason) return { error: 'Say why, so the others can see it later.', field: 'reason' };
  return run(() => asMember(async (q) => { if (!(await q(`update public.${t} set status='void', void_reason=$2 where id=$1 returning id`, [id, reason])).length) throw { code: '42501' }; }), 'Voided. It stays on record with the reason.');
}
export async function taxSettingsAction(_: State, fd: FormData): Promise<State> {
  const trn = String(fd.get('company_trn') ?? '').replace(/\s/g, ''), address = String(fd.get('company_address') ?? '').trim(), v = String(fd.get('vat_registered') ?? '');
  if (trn && !/^\d{15}$/.test(trn)) return { error: 'The TRN has 15 digits.', field: 'company_trn' }; if (address.length > 500) return { error: 'The address is too long.', field: 'company_address' }; if (!['', 'yes', 'no'].includes(v)) return { error: 'Choose from the list.' };
  return run(() => asMember(async (q) => { if (!(await q('update public.settings set company_trn=$1, company_address=$2, vat_registered=$3 where id=1 returning id', [trn || null, address || null, v === '' ? null : v === 'yes'])).length) throw { code: '42501' }; }), 'Saved.');
}
