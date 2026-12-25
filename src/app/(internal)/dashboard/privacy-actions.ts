'use server';
import { revalidatePath } from 'next/cache';
import { asMember, type Member } from '@/lib/auth';
import { bindings } from '@/lib/cloudflare';
import { friendly, type Q } from '@/lib/db';
import * as d1p from '@/lib/privacy-server';
import { drop } from '@/lib/storage';
import type { State } from '../actions';
import { actor, d1, d1HoldId, d1HoldOpen, d1Request } from './privacy-d1';

/**
 * Owner actions on the privacy of website requests. The rules are in the databases: 0013 in Postgres for the dashboard copy, and
 * the D1 migrations for the website record, which src/lib/privacy-server.ts writes. A step on a copied request runs in both, inside
 * one Postgres transaction: if D1 refuses, the dashboard step is undone too. These functions only pass the form on.
 */
const ID = /^[0-9a-f-]{36}$/, D1ID = /^[0-9a-f-]{36}$/i, KEYS = ['request_without_order', 'erase_approvals', 'erase_approval_days'], KINDS = ['order', 'contract', 'dispute', 'investigation', 'legal'] as const;
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
async function act(fn: (q: Q, m: Member) => Promise<unknown>, ok: string): Promise<State> {
  try { await asMember(async (q, m) => { if (m.role !== 'shareholder') throw { code: '42501' }; await fn(q, m); }); }
  catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: explain(e) }; }
  revalidatePath('/dashboard', 'layout'); return { ok };
}
/** The database refusing a step (before anything else ran) as the dashboard words it; a D1 rule's own sentence; anything else,
 * such as a dropped connection or R2 failing after D1 already erased, as unfinished, never as "nothing was changed". */
function explain(e: unknown) {
  if (refused(e)) return friendly(e);
  const m = /D1_ERROR: (.+?)(?::? SQLITE_[A-Z_]+| \(extended|$)/.exec(String((e as Error)?.message ?? e))?.[1]?.trim();
  if (m) return /CHECK constraint|NOT NULL|FOREIGN KEY/i.test(m) ? 'One of the values is missing or not valid on the website record.' : m.replace(/\.?$/, '.');
  if (e instanceof Error && /required\.$|^No such request/.test(e.message)) return e.message; // src/lib/erasure.ts checks
  console.error(e); return UNFINISHED;
}
const UNFINISHED = 'The website record could not be finished just now. Nothing is lost: open the Privacy page and use Try again.';
/** After a failed erase the website record, not the error, says what happened: once its details are erased, any later step
 * (ledger, files, a log entry) failing leaves the erasure unfinished, never refused; and if every step is done (the failure was
 * only the answer getting lost), it is erased. The dashboard copy follows at the next sync either way. */
async function afterErase(r: State, d1Id: string | null): Promise<State> {
  const db = d1(); if (!r?.error || !d1Id || !db) return r;
  try {
    const [x] = await db.all<{ erased: number; n: number | null }>('select e.erased_at is not null erased, u.ledger_pending + u.files_pending n from enquiries e left join erasures_unfinished u on u.id = e.id where e.id = ?', d1Id);
    if (x?.n) return { error: UNFINISHED }; if (x?.erased) return { ok: 'Personal details erased.' }; return r;
  } catch { return { error: UNCONFIRMED }; } // the website record cannot be read back: say so, never a bare network error
}
const UNCONFIRMED = 'The website record did not answer, so this erasure could not be confirmed. Nothing is lost: open the Privacy page in a minute and use Try again if the request is listed there.';
/** A request only the dashboard has, after a failed erase: the database says whether the transaction went through (the answer
 * can be lost after the commit), and only then is the owner told what happened. */
async function dashboardOnlyOutcome(id: string): Promise<State> {
  try {
    const [x] = await asMember((q) => q<{ erased: boolean }>('select erased_at is not null erased from enquiries where id = $1', [id]));
    if (x?.erased) return { ok: 'Personal details erased.' };
    return { error: 'Some stored files could not be deleted just now, so the request was not erased. Files already deleted are gone for good; the request and its other files are unchanged. Erase it again in a minute to finish.' };
  } catch { return { error: 'The erasure could not be confirmed just now. Open the request in a minute: if it is not shown as erased, erase it again.' }; }
}
const bad = (): State => ({ error: 'Unknown record.' });
/** A refusal worded for the owner, shown as it is. */
const refuse = (message: string) => Object.assign(new Error(message), { code: 'P0001', severity: 'ERROR' });
/** A refusal: the app's own (a plain `{ code }`, as act() throws for a wrong role) or a Postgres error report (severity and
 * SQLSTATE) that is not a connection, resource or server failure. */
const refused = (e: unknown) => { const x = e as { code?: unknown; severity?: unknown }; if (typeof x?.code !== 'string' || !/^[0-9A-Z]{5}$/.test(x.code)) return false;
  return !(e instanceof Error) || (typeof x.severity === 'string' && !/^(08|40|53|57|58|XX)/.test(x.code)); };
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
  if (!ID.test(id)) return bad(); let note = 'Personal details erased.', d1Id: string | null = null, dropping = false;
  const r = await act(async (q, m) => {
    const s = await source(q, id), files = await q<{ path: string }>('select path from files where enquiry_id = $1', [id]); d1Id = s.d1;
    await q('select app.erase_request($1)', [id]);
    if (s.d1) { const done = await d1p.eraseRequest(s.d1, actor(m)); if (!done.done) note = 'Personal details erased. Some steps on the website record are unfinished: see the Privacy page.'; return; }
    // A request that only the dashboard has: delete its files, and record the erasure outside the database so a restore cannot undo it.
    dropping = true; for (const f of files) await drop(f.path);
    const r2 = bindings()?.FILES; if (r2) await d1p.r2Ledger(r2).record({ id, reference: s.reference, erased_at: new Date().toISOString() });
  }, note);
  if (r?.ok) return { ok: note };
  // A request only the dashboard has: its erasure is undone with the transaction, but some files may already be deleted.
  if (dropping) return dashboardOnlyOutcome(id);
  return afterErase(r, d1Id); // d1Id is set only inside act(), once a shareholder is let in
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
async function byReference(fd: FormData) { const r = await d1Request(text(fd, 'reference')); if (!r) throw refuse('No website request has that reference.'); return r; }
export async function d1ApproveAction(_: State, fd: FormData) {
  if (!d1()) return { error: 'Website requests are only on the live site.' };
  return act(async (_q, m) => { const r = await byReference(fd); await d1p.approveErasure(r.id, actor(m), text(fd, 'reason')); }, 'Your approval is recorded on the website record.');
}
export async function d1EraseAction(enquiryId: string, _: State, __?: FormData) {
  if (!D1ID.test(enquiryId) || !d1()) return bad(); let note = 'Personal details erased on the website record.';
  // The dashboard copy, if there is one, follows at the next sync (app.apply_erasures).
  let started = false; // only once act() has let a shareholder in: anyone else gets its refusal, and learns nothing about the record
  const r = await act(async (_q, m) => { started = true; const done = await d1p.eraseRequest(enquiryId, actor(m)); if (!done.done) note = 'Erased. Some steps are unfinished: see below.'; }, note);
  return r?.ok ? { ok: note } : started ? afterErase(r, enquiryId) : r;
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
  return act(async (q) => { if (!(await d1HoldOpen(holdId))) throw refuse('This hold is not open.'); await q("select app.ask_d1('release_hold', $1, null, $2)", [String(holdId), text(fd, 'reason')]); }, 'Release asked. A second shareholder releases it.');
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
