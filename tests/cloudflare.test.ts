import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { kinds } from '../src/lib/enquiry';

function fresh() { const db = new DatabaseSync(':memory:'); for (const f of readdirSync('cloudflare/migrations').sort()) db.exec(readFileSync(`cloudflare/migrations/${f}`, 'utf8')); return db; }
const add = (db: DatabaseSync, id: string, ip = 'x', kind = 'general', reference: string | null = null) => db.prepare('insert into enquiries (id, kind, name, email, ip_hash, reference) values (?,?,?,?,?,?)').run(id, kind, 'Test', 't@example.com', ip, reference);
const get = (db: DatabaseSync, id: string) => db.prepare('select * from enquiries where id=?').get(id) as { reference: string; status: string };

test('D1 issues the reference itself', () => { const db = fresh(); assert.throws(() => add(db, 'b', 'x', 'general', 'FAKE'), /issued by the database/); add(db, 'a'); assert.match(get(db, 'a').reference, /^OMX-\d{4}-0001-[0-9A-F]{3}$/); });
test('D1 accepts every topic on the form and no other', () => { const db = fresh(); kinds.forEach((k, i) => add(db, k, `n${i}`, k)); assert.throws(() => add(db, 'z', 'z', 'other'), /CHECK/); });
test('D1 stops the seventh request in an hour from one network', () => { const db = fresh(); for (let i = 0; i < 6; i++) add(db, `${i}`); assert.throws(() => add(db, '7'), /rate/); add(db, '8', 'other network'); });
test('D1 requests can be progressed but not renumbered or deleted', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set status='quoted' where id='a'"); assert.equal(get(db, 'a').status, 'quoted');
  assert.throws(() => db.exec("update enquiries set reference='X' where id='a'"), /cannot change/); assert.throws(() => db.exec("delete from enquiries where id='a'"), /never deleted/);
});
test('D1 files need a request and an allowed type', () => { const db = fresh(); db.exec('pragma foreign_keys=on'); add(db, 'a'); const f = (mime: string, e: string) => db.prepare('insert into files (name,mime,size,path,enquiry_id) values (?,?,?,?,?)').run('f', mime, 5, mime + e, e); f('image/png', 'a'); assert.throws(() => f('text/html', 'a'), /CHECK/); assert.throws(() => f('image/png', 'none'), /FOREIGN KEY/); });

// Privacy rules (0003_privacy.sql)
const log = (db: DatabaseSync, id: string, action: string, by = 'A', reason = 'customer asked') => db.prepare('insert into privacy_log (enquiry_id, action, by, reason) values (?,?,?,?)').run(id, action, by, reason);
const erase = (db: DatabaseSync, id: string) => db.prepare("update enquiries set name='[erased]', email='[erased]', ip_hash='erased', company=null, phone=null, country=null, vin=null, message=null, internal_note=null, erased_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') where id=?").run(id);
const row = (db: DatabaseSync, id: string) => db.prepare('select * from enquiries where id=?').get(id) as Record<string, unknown>;

test('D1 keeps the acknowledged privacy version once set', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set privacy_version='draft-3' where id='a'");
  assert.throws(() => db.exec("update enquiries set privacy_version='draft-4' where id='a'"), /cannot change/); assert.equal(row(db, 'a').privacy_version, 'draft-3');
});
test('D1 erases personal details only after the erasure is logged', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set phone='+971 50 000 0000', vin='VIN1', make='Volvo' where id='a'");
  assert.throws(() => erase(db, 'a'), /Log the erasure first/);
  log(db, 'a', 'erase'); erase(db, 'a'); const r = row(db, 'a');
  assert.equal(r.name, '[erased]'); assert.equal(r.email, '[erased]'); assert.equal(r.phone, null); assert.equal(r.vin, null); assert.equal(r.ip_hash, 'erased');
  assert.equal(r.make, 'Volvo'); assert.match(String(r.reference), /^OMX-/);
});
test('D1 refuses a partial erasure', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set phone='050' where id='a'"); log(db, 'a', 'erase');
  assert.throws(() => db.exec("update enquiries set name='[erased]', email='[erased]', ip_hash='erased', erased_at='x' where id='a'"), /every personal field/);
});
test('D1 will not erase a request that must be kept, and holds need a logged reason', () => {
  const db = fresh(); add(db, 'a');
  assert.throws(() => db.exec("update enquiries set keep_reason='dispute' where id='a'"), /Log the reason first/);
  log(db, 'a', 'keep', 'A', 'customer dispute'); db.exec("update enquiries set keep_reason='dispute' where id='a'");
  log(db, 'a', 'erase'); assert.throws(() => erase(db, 'a'), /must be kept/);
  assert.throws(() => db.exec("update enquiries set keep_reason=null where id='a'"), /Log the reason first/);
  log(db, 'a', 'release', 'A', 'dispute settled'); db.exec("update enquiries set keep_reason=null where id='a'"); erase(db, 'a');
  assert.throws(() => db.exec("update enquiries set keep_reason='invented' where id='a'"), /CHECK|erased/);
});
test('D1 erased requests are frozen, their file names cleared and new files refused', () => {
  const db = fresh(); db.exec('pragma foreign_keys=on'); add(db, 'a');
  db.prepare('insert into files (name,mime,size,path,enquiry_id) values (?,?,?,?,?)').run('passport scan.pdf', 'application/pdf', 5, 'p1', 'a');
  log(db, 'a', 'erase'); erase(db, 'a');
  assert.equal((db.prepare("select name from files where enquiry_id='a'").get() as { name: string }).name, '[erased]');
  assert.throws(() => db.exec("update enquiries set status='closed' where id='a'"), /cannot change/);
  assert.throws(() => db.prepare('insert into files (name,mime,size,path,enquiry_id) values (?,?,?,?,?)').run('x', 'image/png', 5, 'p2', 'a'), /cannot take files/);
  assert.throws(() => db.exec("delete from enquiries where id='a'"), /never deleted/);
});
test('D1 network hash still cannot be changed except by erasure', () => {
  const db = fresh(); add(db, 'a'); assert.throws(() => db.exec("update enquiries set ip_hash='y' where id='a'"), /cannot change/);
});
test('D1 privacy log needs who and why and cannot be altered', () => {
  const db = fresh(); add(db, 'a'); assert.throws(() => log(db, 'a', 'erase', ' '), /CHECK/); assert.throws(() => log(db, 'a', 'erase', 'A', ''), /CHECK/); assert.throws(() => log(db, 'a', 'delete'), /CHECK/);
  log(db, 'a', 'access'); assert.throws(() => db.exec("update privacy_log set by='B'"), /cannot be changed/); assert.throws(() => db.exec('delete from privacy_log'), /cannot be deleted/);
});
test('D1 retention only lists requests for review: none until the owners set a period, never held ones', () => {
  const db = fresh(); const old = (id: string) => db.prepare("insert into enquiries (id, kind, name, email, ip_hash, status, created_at) values (?, 'general', 'T', 't@example.com', ?, 'closed', '2020-01-01T00:00:00.000Z')").run(id, id);
  old('a'); old('b'); add(db, 'c', 'n3'); db.exec("update enquiries set status='closed' where id='c'");
  const due = () => (db.prepare('select id from requests_due_for_review order by id').all() as { id: string }[]).map((r) => r.id);
  assert.deepEqual(due(), []);
  db.exec("update privacy_settings set days=365 where key='request_without_order'"); assert.deepEqual(due(), ['a', 'b']);
  log(db, 'b', 'keep', 'A', 'order placed'); db.exec("update enquiries set keep_reason='order' where id='b'"); assert.deepEqual(due(), ['a']);
  assert.equal((db.prepare('select count(*) n from enquiries').get() as { n: number }).n, 3);
  assert.throws(() => db.exec("update privacy_settings set days=0"), /CHECK/);
});
