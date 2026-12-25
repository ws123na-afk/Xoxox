import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { approveErasure, eraseRequest, confirmCopiesRemoved, type Sql } from '../src/lib/erasure';

const fresh = () => { const d = new DatabaseSync(':memory:'); d.exec('pragma foreign_keys=on'); for (const f of readdirSync('cloudflare/migrations').sort()) d.exec(readFileSync(`cloudflare/migrations/${f}`, 'utf8')); return d; };
const sql = (d: DatabaseSync): Sql => ({ run: async (q, ...a) => d.prepare(q).run(...(a as never[])), all: async <T,>(q: string, ...a: unknown[]) => d.prepare(q).all(...(a as never[])) as T[] });
const seed = (d: DatabaseSync) => {
  d.prepare("insert into enquiries (id, kind, name, email, ip_hash, phone, make) values ('a','general','Sara','s@example.com','h','050','Volvo')").run();
  for (const p of ['k1', 'k2']) d.prepare("insert into files (name, mime, size, path, enquiry_id) values ('photo.jpg','image/jpeg',5,?,'a')").run(p);
};

test('erasure end to end: two approvals, details erased, both stored files deleted, copies confirmed, nothing left open', async () => {
  const d = fresh(); seed(d); const db = sql(d); const gone: string[] = [];
  await assert.rejects(eraseRequest(db, { drop: async (k) => { gone.push(k); } }, 'a', 'Manager'), /Not enough approvals/);
  assert.equal(gone.length, 0, 'no file is touched before the database accepts the erasure');
  await approveErasure(db, 'a', 'Manager', 'customer asked by email'); await approveErasure(db, 'a', 'Shareholder B', 'agreed');
  const r = await eraseRequest(db, { drop: async (k) => { gone.push(k); } }, 'a', 'Manager');
  assert.deepEqual([r.files, r.done, gone.sort()], [2, false, ['k1', 'k2']]);
  const row = d.prepare("select name, email, phone, make from enquiries where id='a'").get() as Record<string, unknown>;
  assert.deepEqual({ ...row }, { name: '[erased]', email: '[erased]', phone: null, make: 'Volvo' });
  await confirmCopiesRemoved(db, 'a', 'Manager', 'dashboard copy and alert email deleted');
  assert.equal((d.prepare('select count(*) n from erasures_unfinished').get() as { n: number }).n, 0);
});
test('erasure interrupted by a storage failure stays listed as unfinished and completes on retry without erasing twice', async () => {
  const d = fresh(); seed(d); const db = sql(d);
  await approveErasure(db, 'a', 'Manager', 'asked'); await approveErasure(db, 'a', 'Shareholder B', 'agreed');
  await assert.rejects(eraseRequest(db, { drop: async (k) => { if (k === 'k2') throw new Error('storage offline'); } }, 'a', 'Manager'), /storage offline/);
  const open = d.prepare('select files_pending from erasures_unfinished where id=?').get('a') as { files_pending: number };
  assert.equal(open.files_pending, 1, 'the failed step is visible');
  assert.equal((d.prepare("select name from enquiries where id='a'").get() as { name: string }).name, '[erased]', 'personal details are already gone');
  const gone: string[] = []; const r = await eraseRequest(db, { drop: async (k) => { gone.push(k); } }, 'a', 'Manager');
  assert.deepEqual([r.files, gone.sort()], [2, ['k1', 'k2']]);
  assert.equal((d.prepare("select count(*) n from privacy_log where action='files_removed'").get() as { n: number }).n, 1);
});
test('erasure is refused for a held request and needs a named person and reason', async () => {
  const d = fresh(); seed(d); const db = sql(d);
  await assert.rejects(approveErasure(db, 'a', ' ', 'x'), /Who approves/); await assert.rejects(approveErasure(db, 'a', 'Manager', ''), /reason/);
  d.prepare("insert into privacy_log (enquiry_id, action, by, reason) values ('a','keep','Manager','order placed')").run(); d.exec("update enquiries set keep_reason='order' where id='a'");
  await approveErasure(db, 'a', 'Manager', 'asked'); await approveErasure(db, 'a', 'Shareholder B', 'agreed');
  const gone: string[] = []; await assert.rejects(eraseRequest(db, { drop: async (k) => { gone.push(k); } }, 'a', 'Manager'), /must be kept/); assert.deepEqual(gone, []);
  await assert.rejects(eraseRequest(db, { drop: async () => {} }, 'nope', 'Manager'), /No such request/);
});
