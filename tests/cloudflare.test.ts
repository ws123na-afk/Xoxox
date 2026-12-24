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
