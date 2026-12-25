/**
 * Erasing a website request (D1) and its stored files. The database rules in cloudflare/migrations/0004_privacy.sql do the
 * checking: enough recent approvals from different people, no keep reason, every personal field at once. This module only
 * runs the steps in a safe order and records each one, so an interrupted erasure shows in `erasures_unfinished` and can be
 * run again. The dashboard calls it; it never runs on its own.
 */
export type Sql = { run(sql: string, ...args: unknown[]): Promise<unknown>; all<T>(sql: string, ...args: unknown[]): Promise<T[]> };
export type Store = { drop(key: string): Promise<void> };

const clean = (s: string) => s.trim();
const need = (s: string, what: string) => { if (!clean(s)) throw new Error(`${what} is required.`); return clean(s); };

/** One person approves erasing one request. Their name and reason go in the privacy log, which cannot be changed. */
export async function approveErasure(db: Sql, id: string, by: string, reason: string) {
  await db.run('insert into privacy_log (enquiry_id, action, by, reason) values (?, ?, ?, ?)', id, 'erase', need(by, 'Who approves'), need(reason, 'The reason'));
}

/** Erases personal details in place, then deletes the stored files. Safe to call again after a failure. */
export async function eraseRequest(db: Sql, store: Store, id: string, by: string): Promise<{ files: number; done: boolean }> {
  const who = need(by, 'Who erases');
  const [r] = await db.all<{ erased_at: string | null }>('select erased_at from enquiries where id = ?', id);
  if (!r) throw new Error('No such request.');
  const files = await db.all<{ path: string }>('select path from files where enquiry_id = ?', id);
  if (!r.erased_at) {
    await db.run(`update enquiries set name = '[erased]', email = '[erased]', ip_hash = 'erased', company = null, phone = null, country = null,
      vin = null, message = null, internal_note = null, erased_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = ?`, id);
  }
  const [logged] = await db.all<{ n: number }>("select count(*) n from privacy_log where enquiry_id = ? and action = 'files_removed'", id);
  if (!logged.n) {
    for (const f of files) await store.drop(f.path); // a failure stops here, before the log entry, so the erasure stays unfinished
    await db.run('insert into privacy_log (enquiry_id, action, by, reason) values (?, ?, ?, ?)', id, 'files_removed', who, `${files.length} stored file(s) deleted`);
  }
  const [open] = await db.all<{ n: number }>('select count(*) n from erasures_unfinished where id = ?', id);
  return { files: files.length, done: !open.n };
}

/** Records that the copies outside D1 are gone: the dashboard's copy of the request, alert emails, exports. */
export async function confirmCopiesRemoved(db: Sql, id: string, by: string, what: string) {
  await db.run('insert into privacy_log (enquiry_id, action, by, reason) values (?, ?, ?, ?)', id, 'copies_removed', need(by, 'Who confirms'), need(what, 'What was removed'));
}
