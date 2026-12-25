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
test('D1 keeps one request per submit key and lets old callers send without one', () => {
  const db = fresh(); const put = (id: string, key: string | null) => db.prepare('insert into enquiries (id, kind, name, email, ip_hash, submit_key) values (?,?,?,?,?,?)').run(id, 'general', 'Test', 't@example.com', 'k' + id, key);
  put('a', 'same-key-aaaa-bbbb'); assert.throws(() => put('b', 'same-key-aaaa-bbbb'), /UNIQUE/); put('c', null); put('d', null);
  assert.throws(() => put('e', 'short'), /CHECK/); assert.throws(() => db.exec("update enquiries set submit_key='other-key-cccc-dddd' where id='a'"), /cannot change/);
  assert.equal((db.prepare("select count(*) n from enquiries").get() as { n: number }).n, 3);
});

// Privacy rules (0004_privacy.sql)
const log = (db: DatabaseSync, id: string, action: string, by = 'A', reason = 'customer asked') => db.prepare('insert into privacy_log (enquiry_id, action, by, reason) values (?,?,?,?)').run(id, action, by, reason);
const approve = (db: DatabaseSync, id: string) => { log(db, id, 'erase', 'Manager'); log(db, id, 'erase', 'Shareholder B'); };
const erase = (db: DatabaseSync, id: string) => db.prepare("update enquiries set name='[erased]', email='[erased]', ip_hash='erased', company=null, phone=null, country=null, vin=null, message=null, internal_note=null, erased_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') where id=?").run(id);
const setting = (db: DatabaseSync, key: string, value: number | null) => { db.prepare("insert into settings_changes (key, value, proposed_by, reason, approved_by, approved_at) values (?, ?, 'Manager', 'test', 'Shareholder B', strftime('%Y-%m-%dT%H:%M:%fZ','now'))").run(key, value); db.prepare('update privacy_settings set value = ? where key = ?').run(value, key); };
const row = (db: DatabaseSync, id: string) => db.prepare('select * from enquiries where id=?').get(id) as Record<string, unknown>;

test('D1 keeps the acknowledged privacy version once set', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set privacy_version='draft-3' where id='a'");
  assert.throws(() => db.exec("update enquiries set privacy_version='draft-4' where id='a'"), /cannot change/); assert.equal(row(db, 'a').privacy_version, 'draft-3');
});
test('D1 erasure needs two different people to approve it, by default', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set phone='+971 50 000 0000', vin='VIN1', make='Volvo' where id='a'");
  assert.throws(() => erase(db, 'a'), /Not enough approvals/);
  log(db, 'a', 'erase', 'Manager'); assert.throws(() => erase(db, 'a'), /Not enough approvals/);
  log(db, 'a', 'erase', ' manager '); assert.throws(() => erase(db, 'a'), /Not enough approvals/, 'the same person twice is one approval');
  log(db, 'a', 'erase', 'Shareholder B'); erase(db, 'a'); const r = row(db, 'a');
  assert.equal(r.name, '[erased]'); assert.equal(r.email, '[erased]'); assert.equal(r.phone, null); assert.equal(r.vin, null); assert.equal(r.ip_hash, 'erased');
  assert.equal(r.make, 'Volvo'); assert.match(String(r.reference), /^OMX-/);
});
test('D1 stale approvals do not count, and the number of approvers is a setting that cannot drop below one', () => {
  const db = fresh(); add(db, 'a');
  db.prepare("insert into privacy_log (at, enquiry_id, action, by, reason) values ('2020-01-01T00:00:00.000Z','a','erase','Shareholder B','old')").run();
  log(db, 'a', 'erase', 'Manager'); assert.throws(() => erase(db, 'a'), /Not enough approvals/);
  assert.throws(() => setting(db, 'erase_approvals', 0), /CHECK|At least one/);
  assert.throws(() => setting(db, 'erase_approvals', null), /At least one/);
  assert.throws(() => db.exec("delete from privacy_settings where key='erase_approvals'"), /not removed/);
  setting(db, 'erase_approvals', 1); erase(db, 'a'); assert.equal(row(db, 'a').name, '[erased]');
});
test('D1 refuses a partial erasure', () => {
  const db = fresh(); add(db, 'a'); db.exec("update enquiries set phone='050' where id='a'"); approve(db, 'a');
  assert.throws(() => db.exec("update enquiries set name='[erased]', email='[erased]', ip_hash='erased', erased_at='x' where id='a'"), /every personal field/);
});
test('D1 will not erase a request held for an order, contract, dispute, investigation or legal duty', () => {
  const db = fresh(); add(db, 'a');
  assert.throws(() => db.exec("update enquiries set keep_reason='dispute' where id='a'"), /Log the reason first/);
  for (const why of ['order', 'contract', 'investigation', 'legal', 'dispute']) { log(db, 'a', 'keep', 'A', why); db.exec(`update enquiries set keep_reason='${why}' where id='a'`); }
  approve(db, 'a'); assert.throws(() => erase(db, 'a'), /must be kept/);
  assert.throws(() => db.exec("update enquiries set keep_reason=null where id='a'"), /Log the reason first/);
  log(db, 'a', 'release', 'A', 'dispute settled'); db.exec("update enquiries set keep_reason=null where id='a'"); erase(db, 'a');
  assert.throws(() => db.exec("update enquiries set keep_reason='invented' where id='a'"), /CHECK|erased/);
});
test('D1 erased requests are frozen, file names cleared, new files refused, and listed until files and copies are confirmed removed', () => {
  const db = fresh(); db.exec('pragma foreign_keys=on'); add(db, 'a');
  db.prepare('insert into files (name,mime,size,path,enquiry_id) values (?,?,?,?,?)').run('passport scan.pdf', 'application/pdf', 5, 'p1', 'a');
  approve(db, 'a'); erase(db, 'a');
  assert.equal((db.prepare("select name from files where enquiry_id='a'").get() as { name: string }).name, '[erased]');
  assert.throws(() => db.exec("update enquiries set status='closed' where id='a'"), /cannot change/);
  assert.throws(() => db.prepare('insert into files (name,mime,size,path,enquiry_id) values (?,?,?,?,?)').run('x', 'image/png', 5, 'p2', 'a'), /cannot take files/);
  assert.throws(() => db.exec("delete from enquiries where id='a'"), /never deleted/);
  const open = () => db.prepare('select id, files_pending, copies_pending from erasures_unfinished').all() as { id: string; files_pending: number; copies_pending: number }[];
  assert.deepEqual(open().map((r) => [r.id, r.files_pending, r.copies_pending]), [['a', 1, 1]]);
  log(db, 'a', 'files_removed', 'Manager', 'R2 objects deleted'); assert.deepEqual(open().map((r) => [r.files_pending, r.copies_pending]), [[0, 1]]);
  log(db, 'a', 'copies_removed', 'Manager', 'dashboard copy and alert emails removed'); assert.equal(open().length, 1, 'still open until the erasure is in the ledger outside D1');
  log(db, 'a', 'ledger_recorded', 'Manager', 'erasure recorded outside the database'); assert.deepEqual(open(), []);
});
test('D1 network hash still cannot be changed except by erasure', () => {
  const db = fresh(); add(db, 'a'); assert.throws(() => db.exec("update enquiries set ip_hash='y' where id='a'"), /cannot change/);
});
test('D1 privacy log needs who and why and cannot be altered', () => {
  const db = fresh(); add(db, 'a'); assert.throws(() => log(db, 'a', 'erase', ' '), /CHECK/); assert.throws(() => log(db, 'a', 'erase', 'A', ''), /CHECK/); assert.throws(() => log(db, 'a', 'delete'), /CHECK/);
  log(db, 'a', 'access'); assert.throws(() => db.exec("update privacy_log set by='B'"), /cannot be changed/); assert.throws(() => db.exec('delete from privacy_log'), /cannot be deleted/);
});
test('D1 optional consent is separate from the notice, append-only, and a withdrawal wins', () => {
  const db = fresh(); add(db, 'a'); assert.equal(row(db, 'a').privacy_version, null, 'acknowledging the notice is not consent');
  const consent = (given: number) => db.prepare("insert into consents (enquiry_id, purpose, given, notice_version, source) values ('a','marketing',?,'draft-5','form')").run(given);
  const current = () => (db.prepare("select given from consents_current where enquiry_id='a' and purpose='marketing'").get() as { given: number } | undefined)?.given;
  assert.equal(current(), undefined); consent(1); assert.equal(current(), 1); consent(0); assert.equal(current(), 0);
  assert.throws(() => db.exec('update consents set given=1'), /cannot be changed/); assert.throws(() => db.exec('delete from consents'), /cannot be deleted/);
  assert.throws(() => db.prepare("insert into consents (enquiry_id, purpose, given, notice_version, source) values ('a','profiling',1,'draft-5','form')").run(), /CHECK/);
});
test('D1 retention lists requests 12 months after the last meaningful interaction, never held ones, and erases nothing', () => {
  const db = fresh(); const old = (id: string) => db.prepare("insert into enquiries (id, kind, name, email, ip_hash, status, created_at) values (?, 'general', 'T', 't@example.com', ?, 'closed', '2020-01-01T00:00:00.000Z')").run(id, id);
  old('a'); old('b'); old('d'); add(db, 'c', 'n3'); db.exec("update enquiries set status='closed' where id='c'");
  db.exec("update enquiries set last_contact_at=strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 month') where id='d'");
  const due = () => (db.prepare('select id from requests_due_for_review order by id').all() as { id: string }[]).map((r) => r.id);
  assert.equal((db.prepare("select value from privacy_settings where key='request_without_order'").get() as { value: number }).value, 365);
  assert.deepEqual(due(), ['a', 'b']);
  log(db, 'b', 'keep', 'A', 'order placed'); db.exec("update enquiries set keep_reason='order' where id='b'"); assert.deepEqual(due(), ['a']);
  setting(db, 'request_without_order', null); assert.deepEqual(due(), []);
  assert.equal((db.prepare('select count(*) n from enquiries').get() as { n: number }).n, 4);
  assert.throws(() => setting(db, 'request_without_order', 0), /CHECK/);
});
