'use server';
import { revalidatePath } from 'next/cache';
import { asMember, type Member } from '@/lib/auth';
import { bindings } from '@/lib/cloudflare';
import { friendly, type Q } from '@/lib/db';
import * as d1p from '@/lib/privacy-server';
import { drop } from '@/lib/storage';
import type { State } from '../actions';
import { actor, d1, d1HoldId, d1HoldOpen, d1Request } from './privacy-d1';
import { requireChecked } from './requests-sync';

/**
 * Owner actions on the privacy of website requests. The rules are in the databases: 0013 in Postgres for the dashboard copy, and
 * the D1 migrations for the website record, which src/lib/privacy-server.ts writes. A step on a copied request runs in both, inside
 * one Postgres transaction: if D1 refuses, the dashboard step is undone too. These functions only pass the form on.
 */
const ID = /^[0-9a-f-]{36}$/, D1ID = /^[0-9a-f-]{36}$/i, KEYS = ['request_without_order', 'erase_approvals', 'erase_approval_days'], KINDS = ['order', 'contract', 'dispute', 'investigation', 'legal'] as const;
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
async function act(fn: (q: Q, m: Member) => Promise<unknown>, ok: string): Promise<State> {
  try { await requireChecked(); await asMember(async (q, m) => { if (m.role !== 'shareholder') throw { code: '42501' }; await fn(q, m); }); }
  catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; }
  revalidatePath('/dashboard', 'layout'); return { ok };
}
const bad = (): State => ({ error: 'Unknown record.' });
/** The D1 id of a copied request, when this site has D1. */
async function source(q: Q, id: string) {
  const [e] = await q<{ source_id: string | null; reference: string }>('select source_id, reference from enquiries where id = $1', [id]);
  return { d1: e?.source_id && d1() ? e.source_id : null, reference: e?.reference ?? '' };
}

// A request in the dashboard copy.
export async function approveErasureAction(id: string, _: State, fd: FormData) {
  if (!ID.test(id)) return bad(); const why = text(fd, 'reason');
  return act(async (q, m) => { await q('select app.approve_erasure($1, $2)', [id, why]); const s = await source(q, id); if (s.d1) await d1p.approveErasure(s.d1, actor(m), why); }, 'Your approval is recorded.');
}
export async function eraseAction(id: string, _: State, __?: FormData) {
  if (!ID.test(id)) return bad(); let note = 'Personal details erased.';
  const r = await act(async (q, m) => {
    const s = await source(q, id), files = await q<{ path: string }>('select path from files where enquiry_id = $1', [id]);
    await q('select app.erase_request($1)', [id]);
    if (s.d1) { const done = await d1p.eraseRequest(s.d1, actor(m)); if (!done.done) note = 'Personal details erased. Some steps on the website record are unfinished: see the Privacy page.'; return; }
    // A request that only the dashboard has: delete its files, and record the erasure outside the database so a restore cannot undo it.
    for (const f of files) await drop(f.path);
    const r2 = bindings()?.FILES; if (r2) await d1p.r2Ledger(r2).record({ id, reference: s.reference, erased_at: new Date().toISOString() });
  }, note);
  return r?.ok ? { ok: note } : r;
}
export async function holdAction(id: string, _: State, fd: FormData) {
  if (!ID.test(id)) return bad(); const kind = text(fd, 'kind'), note = text(fd, 'note'), review = text(fd, 'review_by');
  return act(async (q, m) => {
    const [{ h }] = await q<{ h: string }>('select app.hold_request($1, $2, $3, $4::date) h', [id, kind, note, review || null]); const s = await source(q, id);
    if (s.d1 && KINDS.includes(kind as (typeof KINDS)[number])) { await d1p.createHold(s.d1, kind as (typeof KINDS)[number], note, actor(m), review); await q('select app.link_hold($1, $2)', [h, await d1HoldId(s.d1)]); }
  }, 'The request is now kept.');
}
export async function reviewHoldAction(hid: string, _: State, fd: FormData) {
  if (!ID.test(hid)) return bad(); const note = text(fd, 'note'), next = text(fd, 'review_by');
  return act(async (q, m) => {
    await q('select app.review_hold($1, $2, $3::date)', [hid, note, next || null]);
    const [h] = await q<{ sid: string | null }>('select source_hold_id::text sid from holds where id = $1', [hid]); if (h?.sid && d1()) await d1p.reviewHold(Number(h.sid), actor(m), next);
  }, 'Review recorded.');
}
export async function askReleaseAction(hid: string, _: State, fd: FormData) { if (!ID.test(hid)) return bad(); return act((q) => q('select app.ask_release($1, $2)', [hid, text(fd, 'reason')]), 'Release asked. A second shareholder releases it.'); }
export async function releaseHoldAction(hid: string, _: State, __?: FormData) {
  if (!ID.test(hid)) return bad();
  return act(async (q, m) => {
    await q('select app.release_hold($1)', [hid]);
    const [h] = await q<{ sid: string | null; reason: string; seat: Member['seat']; asker: string }>('select h.source_hold_id::text sid, h.release_reason reason, a.seat, a.id asker from holds h join members a on a.id = h.release_asked_by where h.id = $1', [hid]);
    if (h?.sid && d1()) await d1p.releaseHold(Number(h.sid), actor(m), actor({ seat: h.seat, id: h.asker }), h.reason);
  }, 'Hold released.');
}

// Privacy settings: the dashboard copy and the website record change together.
export async function proposeSettingAction(key: string, _: State, fd: FormData) {
  if (!KEYS.includes(key)) return bad(); const raw = text(fd, 'value'), clear = raw === '', why = text(fd, 'reason');
  if (!clear && !/^\d{1,5}$/.test(raw)) return { error: 'Enter a whole number, or leave it empty to remove the rule.' };
  return act(async (q, m) => {
    await q('select app.propose_privacy_setting($1, $2, $3, $4)', [key, clear ? null : Number(raw), clear, why]);
    if (d1()) await q('select app.link_setting($1, $2)', [key, await d1p.proposeSetting(key, clear ? null : Number(raw), actor(m), why)]);
  }, 'Proposed. A second shareholder confirms it.');
}
export async function confirmSettingAction(key: string, seen: string, _: State, __?: FormData) {
  if (!KEYS.includes(key)) return bad();
  return act(async (q, m) => {
    const [s] = await q<{ sid: string | null }>('select proposed_source_id::text sid from privacy_settings where key = $1', [key]);
    await q('select app.confirm_privacy_setting($1, $2::timestamptz)', [key, seen]);
    if (s?.sid && d1()) await d1p.approveSetting(Number(s.sid), actor(m));
  }, 'Setting changed.');
}

// Website requests in D1, for when they are not copied to the dashboard. Found by reference; no customer details are shown.
async function byReference(fd: FormData) { const r = await d1Request(text(fd, 'reference')); if (!r) throw new Error('No website request has that reference.'); return r; }
export async function d1ApproveAction(_: State, fd: FormData) {
  if (!d1()) return { error: 'Website requests are only on the live site.' };
  return act(async (_q, m) => { const r = await byReference(fd); await d1p.approveErasure(r.id, actor(m), text(fd, 'reason')); }, 'Your approval is recorded on the website record.');
}
export async function d1EraseAction(enquiryId: string, _: State, __?: FormData) {
  if (!D1ID.test(enquiryId) || !d1()) return bad(); let note = 'Personal details erased on the website record.';
  // The dashboard copy, if there is one, follows at the next sync (app.apply_erasures).
  const r = await act(async (_q, m) => { const done = await d1p.eraseRequest(enquiryId, actor(m)); if (!done.done) note = 'Erased. Some steps are unfinished: see below.'; }, note);
  return r?.ok ? { ok: note } : r;
}
export async function d1HoldAction(_: State, fd: FormData) {
  const kind = text(fd, 'kind'); if (!d1() || !KINDS.includes(kind as (typeof KINDS)[number])) return bad();
  return act(async (_q, m) => { const r = await byReference(fd); await d1p.createHold(r.id, kind as (typeof KINDS)[number], text(fd, 'note'), actor(m), text(fd, 'review_by')); }, 'The website request is now kept.');
}
export async function d1ReviewHoldAction(holdId: number, _: State, fd: FormData) {
  if (!Number.isSafeInteger(holdId) || !d1()) return bad();
  return act(async (_q, m) => d1p.reviewHold(holdId, actor(m), text(fd, 'review_by')), 'Review recorded.');
}
export async function d1AskReleaseAction(holdId: number, _: State, fd: FormData) {
  if (!Number.isSafeInteger(holdId) || !d1()) return bad();
  return act(async (q) => { if (!(await d1HoldOpen(holdId))) throw new Error('This hold is not open.'); await q("select app.ask_d1('release_hold', $1, null, $2)", [String(holdId), text(fd, 'reason')]); }, 'Release asked. A second shareholder releases it.');
}
/** Carries out a step another shareholder asked for: releasing a D1 hold, or recording a processor approval. */
export async function d1TakeAction(askId: string, _: State, __?: FormData) {
  if (!ID.test(askId) || !d1()) return bad();
  return act(async (q, m) => {
    const [a] = await q<{ kind: string; target: string; document: string | null; reason: string; seat: Member['seat']; asker: string }>('select t.kind, t.target, t.document, t.reason, a.seat, a.id asker from app.take_d1($1) t join members a on a.id = t.asked_by', [askId]);
    if (a.kind === 'release_hold') await d1p.releaseHold(Number(a.target), actor(m), actor({ seat: a.seat, id: a.asker }), a.reason);
    else { const [p, item, status] = a.target.split(':'); await d1p.recordProcessorApproval(p, item as 'dpa', status as 'approved', a.document ?? '', actor({ seat: a.seat, id: a.asker }), actor(m)); }
  }, 'Done.');
}
export async function d1CancelAction(askId: string, _: State, __?: FormData) { if (!ID.test(askId)) return bad(); return act((q) => q('select app.cancel_d1($1)', [askId]), 'Withdrawn.'); }
export async function processorAskAction(_: State, fd: FormData) {
  const target = `${text(fd, 'processor')}:${text(fd, 'item')}:${text(fd, 'status')}`; if (!d1()) return { error: 'Processor approvals are kept on the live site.' };
  return act((q) => q("select app.ask_d1('processor', $1, $2, $3)", [target, text(fd, 'document'), text(fd, 'reason')]), 'Recorded as waiting. A second shareholder confirms it.');
}
export async function copiesRemovedAction(enquiryId: string, _: State, fd: FormData) {
  if (!D1ID.test(enquiryId) || !d1()) return bad();
  return act(async (_q, m) => d1p.confirmCopiesRemoved(enquiryId, actor(m), text(fd, 'what')), 'Recorded.');
}

// Requests from people about their data, and incidents.
export async function privacyRequestAction(_: State, fd: FormData) { return act((q) => q('select app.add_privacy_request($1, $2::date, $3, $4)', [text(fd, 'kind'), text(fd, 'received_on') || null, text(fd, 'reference'), text(fd, 'note')]), 'Recorded. It is due in 30 days.'); }
export async function closePrivacyRequestAction(rid: string, _: State, fd: FormData) { if (!ID.test(rid)) return bad(); return act((q) => q('select app.close_privacy_request($1, $2)', [rid, text(fd, 'outcome')]), 'Closed.'); }
export async function incidentAction(_: State, fd: FormData) { return act((q) => q('select app.add_incident($1::timestamptz, $2, $3)', [text(fd, 'found_at') ? `${text(fd, 'found_at')}+04:00` : null, text(fd, 'summary'), text(fd, 'affected')]), 'Incident recorded.'); }
export async function closeIncidentAction(iid: string, _: State, fd: FormData) { if (!ID.test(iid)) return bad(); const told = text(fd, 'notified'); return act((q) => q('select app.close_incident($1, $2, $3)', [iid, text(fd, 'decision'), told === 'yes' ? true : told === 'no' ? false : null]), 'Incident closed.'); }
