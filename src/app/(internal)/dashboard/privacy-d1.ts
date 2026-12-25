import 'server-only';
import type { Member } from '@/lib/auth';
import { bindings, onCloudflare } from '@/lib/cloudflare';
import { d1Sql } from '@/lib/privacy-server';

/**
 * Website requests live in D1 on Cloudflare, so their privacy records (approvals, holds, erasure, settings, processor approvals)
 * are kept there by src/lib/privacy-server.ts. This file only reads D1 for the owners' Privacy page and says who acts.
 * Off Cloudflare (local mode) there is no D1 and these return null.
 */
export const d1 = () => { const db = onCloudflare ? bindings()?.DB : undefined; return db ? d1Sql(db) : null; };
/** The name D1 records. D1 counts different names, so it must be the same for one person everywhere. */
export const actor = (m: Pick<Member, 'seat' | 'id'>) => (m.seat ? `seat ${m.seat}` : `member ${m.id}`);

export type D1Hold = { id: number; enquiry_id: string; reference: string; kind: string; note: string; created_by: string; review_by: string; due: number };
export type D1Unfinished = { id: string; reference: string; erased_at: string; ledger_pending: number; files_pending: number; copies_pending: number };
export type D1Waiting = { id: string; reference: string; approvers: string; n: number };

export async function d1Overview() {
  const db = d1(); if (!db) return null;
  const [s] = await db.all<{ need: number; days: number }>("select (select coalesce(value, 1) from privacy_settings where key = 'erase_approvals') need, (select coalesce(value, 7) from privacy_settings where key = 'erase_approval_days') days");
  return {
    need: s.need, days: s.days,
    due: await db.all<{ id: string; reference: string; last_contact_at: string; status: string }>('select id, reference, last_contact_at, status from requests_due_for_review order by last_contact_at limit 100'),
    holds: await db.all<D1Hold>("select h.id, h.enquiry_id, e.reference, h.kind, h.note, h.created_by, substr(h.review_by, 1, 10) review_by, h.review_by < strftime('%Y-%m-%dT%H:%M:%fZ', 'now') due from legal_holds h join enquiries e on e.id = h.enquiry_id where h.released_at is null order by due desc, h.review_by"),
    unfinished: await db.all<D1Unfinished>('select id, reference, erased_at, ledger_pending, files_pending, copies_pending from erasures_unfinished order by erased_at'),
    waiting: await db.all<D1Waiting>(`select e.id, e.reference, group_concat(distinct l.by) approvers, count(distinct lower(trim(l.by))) n from privacy_log l join enquiries e on e.id = l.enquiry_id
      where l.action = 'erase' and e.erased_at is null and l.at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-' || ? || ' days') group by e.id, e.reference order by max(l.at) desc`, s.days),
    processors: await db.all<{ processor: string; item: string; status: string; at: string; document: string }>('select processor, item, status, at, document from processor_status order by processor, item'),
    copy: !!(await db.all<{ allowed: number }>('select allowed from request_copy_allowed'))[0]?.allowed,
  };
}
/** One website request by its reference, with only what a privacy decision needs: no customer details. */
export async function d1Request(reference: string) {
  const db = d1(); if (!db) return null;
  const [r] = await db.all<{ id: string; reference: string; erased_at: string | null; keep_reason: string | null }>('select id, reference, erased_at, keep_reason from enquiries where reference = ?', reference.trim().toUpperCase());
  return r ?? null;
}
export async function d1HoldId(enquiryId: string) {
  const db = d1(); if (!db) return null;
  return (await db.all<{ id: number }>('select max(id) id from legal_holds where enquiry_id = ?', enquiryId))[0]?.id ?? null;
}
export async function d1HoldOpen(holdId: number) {
  const db = d1(); if (!db) return null;
  return (await db.all<{ id: number; enquiry_id: string }>('select id, enquiry_id from legal_holds where id = ? and released_at is null', holdId))[0] ?? null;
}
