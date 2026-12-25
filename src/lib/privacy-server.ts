import 'server-only';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { bindings } from './cloudflare';
import { drop } from './storage';
import * as p from './erasure';

/** D1 and R2 wired for the privacy functions in ./erasure. Owners only: the dashboard checks the role before calling any of these. */
export const d1Sql = (d: D1Database): p.Sql => ({
  run: (q, ...a) => d.prepare(q).bind(...a).run(),
  all: async <T,>(q: string, ...a: unknown[]) => ((await d.prepare(q).bind(...a).all<T>()).results ?? []) as T[],
});
/** One small object per erasure under erasures/, holding only the request id, reference and time: no customer details. */
export const r2Ledger = (r2: R2Bucket): p.Ledger => ({
  record: async (e) => { await r2.put(`erasures/${e.id}.json`, JSON.stringify(e), { customMetadata: { reference: e.reference, erased_at: e.erased_at } }); },
  list: async () => {
    const out: p.LedgerEntry[] = []; let cursor: string | undefined;
    do {
      const page = await r2.list({ prefix: 'erasures/', cursor, include: ['customMetadata'] });
      for (const o of page.objects) out.push({ id: o.key.slice('erasures/'.length, -'.json'.length), reference: o.customMetadata?.reference ?? '', erased_at: o.customMetadata?.erased_at ?? '' });
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return out;
  },
});
function wired() {
  const b = bindings(); if (!b?.DB || !b.FILES) throw new Error('Privacy actions run only on Cloudflare, where the website requests are stored.');
  return { db: d1Sql(b.DB), ledger: r2Ledger(b.FILES), store: { drop } };
}

export const approveErasure = (id: string, by: string, reason: string) => p.approveErasure(wired().db, id, by, reason);
export const eraseRequest = (id: string, by: string) => { const w = wired(); return p.eraseRequest(w.db, w.store, w.ledger, id, by); };
export const confirmCopiesRemoved = (id: string, by: string, what: string) => p.confirmCopiesRemoved(wired().db, id, by, what);
/** Call before showing any request data. After a D1 restore it applies recorded erasures again first. */
export const ensureErasuresApplied = () => { const w = wired(); return p.ensureErasuresApplied(w.db, w.store, w.ledger); };
export const createHold = (enquiryId: string, kind: p.HoldKind, note: string, by: string, reviewBy: string) => p.createHold(wired().db, enquiryId, kind, note, by, reviewBy);
export const reviewHold = (holdId: number, by: string, nextReview: string) => p.reviewHold(wired().db, holdId, by, nextReview);
export const releaseHold = (holdId: number, by: string, authorisedBy: string, reason: string) => p.releaseHold(wired().db, holdId, by, authorisedBy, reason);
export const proposeSetting = (key: string, value: number | null, by: string, reason: string) => p.proposeSetting(wired().db, key, value, by, reason);
export const approveSetting = (changeId: number, by: string) => p.approveSetting(wired().db, changeId, by);
export const recordProcessorApproval = (processor: string, item: 'dpa' | 'transfer_assessment', status: 'approved' | 'revoked', document: string, by: string, secondBy: string) =>
  p.recordProcessorApproval(wired().db, processor, item, status, document, by, secondBy);
/** False unless the owners have recorded both the Supabase DPA and the transfer assessment for India, and not revoked either. */
export const copyAllowed = async () => { const b = bindings(); return b?.DB ? p.copyAllowed(d1Sql(b.DB)) : false; };
