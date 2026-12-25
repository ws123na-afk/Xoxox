import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import * as p from '../src/lib/erasure';

const fresh = () => { const d = new DatabaseSync(':memory:'); d.exec('pragma foreign_keys=on'); for (const f of readdirSync('cloudflare/migrations').sort()) d.exec(readFileSync(`cloudflare/migrations/${f}`, 'utf8')); return d; };
const sql = (d: DatabaseSync): p.Sql => ({ run: async (q, ...a) => d.prepare(q).run(...(a as never[])), all: async <T,>(q: string, ...a: unknown[]) => d.prepare(q).all(...(a as never[])) as T[] });
const memLedger = () => { const m = new Map<string, p.LedgerEntry>(); return { m, l: { record: async (e: p.LedgerEntry) => { m.set(e.id, e); }, list: async () => [...m.values()] } as p.Ledger }; };
const seed = (d: DatabaseSync) => {
  d.prepare("insert into enquiries (id, kind, name, email, ip_hash, phone, make) values ('a','general','Sara','s@example.com','h','050','Volvo')").run();
  for (const k of ['k1', 'k2']) d.prepare("insert into files (name, mime, size, path, enquiry_id) values ('photo.jpg','image/jpeg',5,?,'a')").run(k);
};
const sink = () => { const gone: string[] = []; return { gone, store: { drop: async (k: string) => { gone.push(k); } } }; };
const soon = (days: number) => new Date(Date.now() + days * 864e5).toISOString();
const two = async (db: p.Sql) => { await p.approveErasure(db, 'a', 'Manager', 'customer asked by email'); await p.approveErasure(db, 'a', 'Shareholder B', 'agreed'); };
const count = (d: DatabaseSync, q: string) => (d.prepare(q).get() as { n: number }).n;

test('erasure end to end: approvals, details erased, ledger written, files deleted, copies confirmed, nothing open', async () => {
  const d = fresh(); seed(d); const db = sql(d); const { m, l } = memLedger(); const s = sink();
  await assert.rejects(p.eraseRequest(db, s.store, l, 'a', 'Manager'), /Not enough approvals/);
  assert.equal(s.gone.length + m.size, 0, 'nothing outside the database is touched before it accepts the erasure');
  await two(db); const r = await p.eraseRequest(db, s.store, l, 'a', 'Manager');
  assert.deepEqual([r.files, r.done, s.gone.sort(), m.size], [2, false, ['k1', 'k2'], 1]);
  assert.deepEqual(Object.keys(m.get('a')!).sort(), ['erased_at', 'id', 'reference'], 'the ledger holds no customer details');
  assert.deepEqual({ ...(d.prepare("select name, email, phone, make from enquiries where id='a'").get() as object) }, { name: '[erased]', email: '[erased]', phone: null, make: 'Volvo' });
  await p.confirmCopiesRemoved(db, 'a', 'Manager', 'dashboard copy and alert email deleted');
  assert.equal(count(d, 'select count(*) n from erasures_unfinished'), 0);
});
test('erasure interrupted by a storage failure stays unfinished and completes on retry without repeating steps', async () => {
  const d = fresh(); seed(d); const db = sql(d); const { l } = memLedger(); await two(db);
  await assert.rejects(p.eraseRequest(db, { drop: async (k) => { if (k === 'k2') throw new Error('storage offline'); } }, l, 'a', 'Manager'), /storage offline/);
  assert.deepEqual({ ...(d.prepare("select ledger_pending, files_pending from erasures_unfinished where id='a'").get() as object) }, { ledger_pending: 0, files_pending: 1 });
  const s = sink(); const r = await p.eraseRequest(db, s.store, l, 'a', 'Manager');
  assert.deepEqual([r.files, s.gone.sort()], [2, ['k1', 'k2']]);
  assert.equal(count(d, "select count(*) n from privacy_log where action in ('files_removed','ledger_recorded')"), 2);
});
test('a legal hold blocks erasure until a different person authorises its release, and is reviewed on a date', async () => {
  const d = fresh(); seed(d); const db = sql(d); const { l } = memLedger();
  await assert.rejects(p.createHold(db, 'a', 'dispute', 'claim about a gearbox', 'Manager', soon(-1)), /review date/);
  await assert.rejects(p.createHold(db, 'a', 'dispute', 'customer s@example.com', 'Manager', soon(30)), /CHECK/);
  await p.createHold(db, 'a', 'dispute', 'claim about a gearbox', 'Manager', soon(30));
  assert.equal((d.prepare("select keep_reason k from enquiries where id='a'").get() as { k: string }).k, 'dispute');
  await two(db); await assert.rejects(p.eraseRequest(db, sink().store, l, 'a', 'Manager'), /must be kept/);
  assert.throws(() => d.exec("update enquiries set keep_reason=null where id='a'"), /Log the reason first|Release the active hold/);
  await assert.rejects(p.releaseHold(db, 1, 'Manager', 'manager', 'settled'), /different person/);
  await p.reviewHold(db, 1, 'Manager', soon(60)); assert.throws(() => d.exec("update legal_holds set note='x'"), /cannot change/);
  await p.releaseHold(db, 1, 'Manager', 'Shareholder B', 'claim settled in writing');
  assert.equal((d.prepare("select keep_reason k from enquiries where id='a'").get() as { k: string | null }).k, null);
  assert.throws(() => d.exec('delete from legal_holds'), /never deleted/);
  await p.eraseRequest(db, sink().store, l, 'a', 'Manager');
});
test('holds past their review date are listed, and the date moves only with a recorded review', async () => {
  const d = fresh(); seed(d); const db = sql(d); await p.createHold(db, 'a', 'investigation', 'authority inquiry', 'Manager', soon(1));
  assert.equal(count(d, 'select count(*) n from holds_due_for_review'), 0);
  assert.throws(() => d.exec("update legal_holds set review_by='2099-01-01T00:00:00.000Z'"), /review/);
  await assert.rejects(p.reviewHold(db, 1, 'Manager', '2099-01-01T00:00:00.000Z'), /within 12 months/);
  d.exec('drop trigger legal_holds_new'); d.prepare("insert into legal_holds (enquiry_id, kind, note, created_by, review_by) values ('a','legal','tax record','Manager','2020-01-01T00:00:00.000Z')").run();
  assert.equal(count(d, 'select count(*) n from holds_due_for_review'), 1);
});
test('privacy settings change only with a second person, once, and the change is kept', async () => {
  const d = fresh(); const db = sql(d);
  assert.throws(() => d.exec("update privacy_settings set value=1 where key='erase_approvals'"), /approved proposal/);
  const id = await p.proposeSetting(db, 'erase_approvals', 1, 'Manager', 'only one owner reachable this month');
  await assert.rejects(p.approveSetting(db, id, ' manager '), /different person/);
  await p.approveSetting(db, id, 'Shareholder B');
  assert.equal((d.prepare("select value v from privacy_settings where key='erase_approvals'").get() as { v: number }).v, 1);
  assert.throws(() => d.exec("update privacy_settings set value=2 where key='erase_approvals'"), /approved proposal/, 'an approval is used once');
  assert.equal(count(d, "select count(*) n from settings_changes where applied_at is not null"), 1);
  assert.throws(() => d.exec('delete from settings_changes'), /cannot be deleted/);
});
test('after a restore, recorded erasures are applied again before data is shown, even over a hold the restore brought back', async () => {
  const { m, l } = memLedger();
  const live = fresh(); seed(live); const ldb = sql(live);
  await p.createHold(ldb, 'a', 'dispute', 'claim about a gearbox', 'Manager', soon(30));
  await p.releaseHold(ldb, 1, 'Manager', 'Shareholder B', 'claim settled'); await two(ldb); await p.eraseRequest(ldb, sink().store, l, 'a', 'Manager');
  assert.equal(m.size, 1);
  const old = fresh(); seed(old); const odb = sql(old); await p.createHold(odb, 'a', 'dispute', 'claim about a gearbox', 'Manager', soon(30)); // the restored copy, from before the release
  assert.equal((old.prepare("select name from enquiries where id='a'").get() as { name: string }).name, 'Sara');
  const s = sink(); assert.equal(await p.ensureErasuresApplied(odb, s.store, l), 1);
  const r = old.prepare("select name, email, phone, keep_reason from enquiries where id='a'").get() as Record<string, unknown>;
  assert.deepEqual({ ...r }, { name: '[erased]', email: '[erased]', phone: null, keep_reason: null });
  assert.deepEqual(s.gone.sort(), ['k1', 'k2']); assert.equal(count(old, "select count(*) n from privacy_log where action='reapply'"), 1);
  assert.equal(await p.ensureErasuresApplied(odb, sink().store, l), 0, 'running it again changes nothing');
});
test('logs refuse customer details in their reasons', async () => {
  const d = fresh(); seed(d); const db = sql(d);
  await assert.rejects(p.approveErasure(db, 'a', 'Manager', 'asked from s@example.com'), /customer details/);
  await assert.rejects(p.approveErasure(db, 'a', 'Manager', 'called from 0501234567'), /customer details/);
  await p.approveErasure(db, 'a', 'Manager', 'asked by email on 2026-12-25 about OMX-2026-0001-ABC');
});
test('copying requests to Supabase stays off until both its DPA and transfer assessment are approved by two owners, and a revocation stops it', async () => {
  const d = fresh(); const db = sql(d); assert.equal(await p.copyAllowed(db), false);
  await assert.rejects(p.recordProcessorApproval(db, 'supabase', 'dpa', 'approved', 'Supabase DPA signed', 'Manager', 'manager'), /CHECK/);
  await p.recordProcessorApproval(db, 'supabase', 'dpa', 'approved', 'Supabase DPA signed', 'Manager', 'Shareholder B'); assert.equal(await p.copyAllowed(db), false);
  await p.recordProcessorApproval(db, 'supabase', 'transfer_assessment', 'approved', 'India transfer assessment', 'Manager', 'Shareholder B'); assert.equal(await p.copyAllowed(db), true);
  await p.recordProcessorApproval(db, 'supabase', 'dpa', 'revoked', 'DPA ended', 'Manager', 'Shareholder B'); assert.equal(await p.copyAllowed(db), false);
  assert.throws(() => d.exec('delete from processor_approvals'), /cannot be deleted/);
});
