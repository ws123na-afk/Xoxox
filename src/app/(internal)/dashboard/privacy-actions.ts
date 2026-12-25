'use server';
import { revalidatePath } from 'next/cache';
import { asMember } from '@/lib/auth';
import { friendly } from '@/lib/db';
import type { State } from '../actions';

/**
 * Owner actions on the privacy of one website request. The database rules decide (0013): a shareholder only, enough different
 * shareholders for an erasure, a second shareholder to release a hold or confirm a setting. These only pass the form on.
 */
const ID = /^[0-9a-f-]{36}$/;
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
async function act(sql: string, args: unknown[], ok: string): Promise<State> {
  try { await asMember(async (q, m) => { if (m.role !== 'shareholder') throw { code: '42501' }; await q(sql, args); }); }
  catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; }
  revalidatePath('/dashboard', 'layout'); return { ok };
}
const bad = (): State => ({ error: 'Unknown record.' });

export async function approveErasureAction(id: string, _: State, fd: FormData) { if (!ID.test(id)) return bad(); return act('select app.approve_erasure($1, $2)', [id, text(fd, 'reason')], 'Your approval is recorded.'); }
export async function eraseAction(id: string, _: State, __?: FormData) { if (!ID.test(id)) return bad(); return act('select app.erase_request($1)', [id], 'Personal details erased.'); }
export async function holdAction(id: string, _: State, fd: FormData) { if (!ID.test(id)) return bad(); return act('select app.hold_request($1, $2, $3, $4::date)', [id, text(fd, 'kind'), text(fd, 'note'), text(fd, 'review_by') || null], 'The request is now kept.'); }
export async function reviewHoldAction(hid: string, _: State, fd: FormData) { if (!ID.test(hid)) return bad(); return act('select app.review_hold($1, $2, $3::date)', [hid, text(fd, 'note'), text(fd, 'review_by') || null], 'Review recorded.'); }
export async function askReleaseAction(hid: string, _: State, fd: FormData) { if (!ID.test(hid)) return bad(); return act('select app.ask_release($1, $2)', [hid, text(fd, 'reason')], 'Release asked. A second shareholder releases it.'); }
export async function releaseHoldAction(hid: string, _: State, __?: FormData) { if (!ID.test(hid)) return bad(); return act('select app.release_hold($1)', [hid], 'Hold released.'); }
export async function proposeSettingAction(key: string, _: State, fd: FormData) {
  const raw = text(fd, 'value'), clear = raw === ''; if (!clear && !/^\d{1,5}$/.test(raw)) return { error: 'Enter a whole number, or leave it empty to remove the rule.' };
  return act('select app.propose_privacy_setting($1, $2, $3)', [key, clear ? null : Number(raw), clear], 'Proposed. A second shareholder confirms it.');
}
export async function confirmSettingAction(key: string, _: State, __?: FormData) { return act('select app.confirm_privacy_setting($1)', [key], 'Setting changed.'); }
