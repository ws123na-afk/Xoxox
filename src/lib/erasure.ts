/**
 * Privacy administration for website requests in D1: erasure, legal holds, settings changes, processor approvals and re-applying
 * erasures after a backup restore. The database rules (cloudflare/migrations/0004_privacy.sql, 0005_privacy_admin.sql) do the checking;
 * this module runs the steps in a safe order and records each one. Only owners may call it: the dashboard checks that.
 */
export type Sql = { run(sql: string, ...args: unknown[]): Promise<unknown>; all<T>(sql: string, ...args: unknown[]): Promise<T[]> };
export type Store = { drop(key: string): Promise<void> };
/** A record of completed erasures kept outside D1 (R2 under erasures/), so a D1 restore cannot bring erased details back unnoticed. */
export type Ledger = { record(e: LedgerEntry): Promise<void>; list(): Promise<LedgerEntry[]> };
export type LedgerEntry = { id: string; reference: string; erased_at: string };
export type HoldKind = 'order' | 'contract' | 'dispute' | 'investigation' | 'legal';

const need = (s: string, what: string) => { const v = (s ?? '').trim(); if (!v) throw new Error(`${what} is required.`); return v; };
const log = (db: Sql, id: string, action: string, by: string, reason: string) =>
  db.run('insert into privacy_log (enquiry_id, action, by, reason) values (?, ?, ?, ?)', id, action, by, reason);
const ERASE = `update enquiries set name = '[erased]', email = '[erased]', ip_hash = 'erased', company = null, phone = null, country = null,
  vin = null, message = null, internal_note = null, keep_reason = null, erased_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = ?`;

/** One person approves erasing one request. */
export async function approveErasure(db: Sql, id: string, by: string, reason: string) {
  await log(db, id, 'erase', need(by, 'Who approves'), need(reason, 'The reason'));
}

async function finish(db: Sql, store: Store, ledger: Ledger, id: string, who: string) {
  const [r] = await db.all<{ reference: string; erased_at: string }>('select reference, erased_at from enquiries where id = ?', id);
  const done = async (action: string) => ((await db.all<{ n: number }>('select count(*) n from privacy_log where enquiry_id = ? and action = ?', id, action))[0].n > 0);
  if (!(await done('ledger_recorded'))) { await ledger.record({ id, reference: r.reference, erased_at: r.erased_at }); await log(db, id, 'ledger_recorded', who, 'erasure recorded outside the database'); }
  const files = await db.all<{ path: string }>('select path from files where enquiry_id = ?', id);
  if (!(await done('files_removed'))) {
    for (const f of files) await store.drop(f.path); // a failure stops here, before the log entry, so the erasure stays unfinished
    await log(db, id, 'files_removed', who, `${files.length} stored file(s) deleted`);
  }
  const [open] = await db.all<{ n: number }>('select count(*) n from erasures_unfinished where id = ?', id);
  return { files: files.length, done: !open.n };
}

/** Erases personal details in place, records the erasure outside D1, then deletes the stored files. Safe to call again after a failure. */
export async function eraseRequest(db: Sql, store: Store, ledger: Ledger, id: string, by: string): Promise<{ files: number; done: boolean }> {
  const who = need(by, 'Who erases');
  const [r] = await db.all<{ erased_at: string | null }>('select erased_at from enquiries where id = ?', id);
  if (!r) throw new Error('No such request.');
  if (!r.erased_at) await db.run(ERASE.replace('keep_reason = null, ', ''), id);
  return finish(db, store, ledger, id, who);
}

/** Records that the copies outside D1 are gone: the dashboard's copy of the request, alert emails, exports. */
export async function confirmCopiesRemoved(db: Sql, id: string, by: string, what: string) {
  await log(db, id, 'copies_removed', need(by, 'Who confirms'), need(what, 'What was removed'));
}

/**
 * After any restore of D1, before request data is shown: every erasure in the ledger that the restored database no longer has is
 * applied again, with any hold the restore brought back released, and its files deleted. Returns how many were re-applied.
 */
export async function ensureErasuresApplied(db: Sql, store: Store, ledger: Ledger): Promise<number> {
  const entries = await ledger.list(); if (!entries.length) return 0;
  const erased = new Set((await db.all<{ id: string }>('select id from enquiries where erased_at is not null')).map((r) => r.id));
  let n = 0;
  for (const e of entries) {
    if (erased.has(e.id)) continue;
    const [row] = await db.all<{ id: string }>('select id from enquiries where id = ?', e.id); if (!row) continue; // restored to before the request existed
    await log(db, e.id, 'reapply', 'restore check', `erasure of ${e.reference} from ${e.erased_at.slice(0, 10)} applied again after a restore`);
    for (const h of await db.all<{ id: number }>('select id from legal_holds where enquiry_id = ? and released_at is null', e.id))
      await db.run("update legal_holds set released_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), released_by = 'restore check', authorised_by = 'erasure ledger', release_reason = 'erasure recorded before the restore' where id = ?", h.id);
    await db.run(ERASE, e.id);
    await finish(db, store, ledger, e.id, 'restore check'); n++;
  }
  return n;
}

// Legal holds
export async function createHold(db: Sql, enquiryId: string, kind: HoldKind, note: string, by: string, reviewBy: string) {
  await db.run('insert into legal_holds (enquiry_id, kind, note, created_by, review_by) values (?, ?, ?, ?, ?)', enquiryId, kind, need(note, 'A note'), need(by, 'Who holds'), reviewBy);
}
export async function reviewHold(db: Sql, holdId: number, by: string, nextReview: string) {
  await db.run("update legal_holds set reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), reviewed_by = ?, review_by = ? where id = ?", need(by, 'Who reviews'), nextReview, holdId);
}
export async function releaseHold(db: Sql, holdId: number, by: string, authorisedBy: string, reason: string) {
  await db.run("update legal_holds set released_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), released_by = ?, authorised_by = ?, release_reason = ? where id = ?", by, authorisedBy, reason, holdId);
}

// Settings: one person proposes, a different person approves, then it is applied once.
export async function proposeSetting(db: Sql, key: string, value: number | null, by: string, reason: string) {
  await db.run('insert into settings_changes (key, value, proposed_by, reason) values (?, ?, ?, ?)', key, value, need(by, 'Who proposes'), need(reason, 'The reason'));
  return (await db.all<{ id: number }>('select max(id) id from settings_changes'))[0].id;
}
export async function approveSetting(db: Sql, changeId: number, by: string) {
  const [c] = await db.all<{ key: string; value: number | null }>('select key, value from settings_changes where id = ?', changeId); if (!c) throw new Error('No such proposal.');
  await db.run("update settings_changes set approved_by = ?, approved_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = ?", need(by, 'Who approves'), changeId);
  await db.run('update privacy_settings set value = ? where key = ?', c.value, c.key);
}

// Processor approvals, recorded by the owners only. Nothing in this code records one on their behalf.
export async function recordProcessorApproval(db: Sql, processor: string, item: 'dpa' | 'transfer_assessment', status: 'approved' | 'revoked', document: string, by: string, secondBy: string) {
  await db.run('insert into processor_approvals (processor, item, status, document, approved_by, second_by) values (?, ?, ?, ?, ?, ?)', processor, item, status, document, by, secondBy);
}
export async function copyAllowed(db: Sql) { return !!(await db.all<{ allowed: number }>('select allowed from request_copy_allowed'))[0]?.allowed; }
