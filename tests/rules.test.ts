import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite(); const uid = { A: '00000000-0000-4000-8000-00000000000a', B: '00000000-0000-4000-8000-00000000000b', C: '00000000-0000-4000-8000-00000000000c', X: '00000000-0000-4000-8000-0000000000ff' };
type Who = keyof typeof uid | 'anon';
/** Run one statement exactly as the app does: as the authenticated role with that person's id. */
async function as<T = Record<string, unknown>>(who: Who, sql: string, p: unknown[] = []): Promise<T[]> {
  return db.transaction(async (tx) => { await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [who === 'anon' ? '' : uid[who]]); await tx.exec(`set local role ${who === 'anon' ? 'anon' : 'authenticated'}`); return (await tx.query<T>(sql, p)).rows; });
}
const one = async (w: Who, s: string, p: unknown[] = []) => (await as<{ id: string; status: string }>(w, s, p))[0];
const fails = (p: Promise<unknown>, re: RegExp) => assert.rejects(p, re);
before(async () => {
  for (const f of ['local/00_supabase_shim', 'migrations/0001_core', 'migrations/0002_rules', 'migrations/0003_seats']) await db.exec(readFileSync(`supabase/${f}.sql`, 'utf8'));
  for (const s of ['A', 'B', 'C', 'X'] as const) { await db.query('insert into auth.users values ($1,$2)', [uid[s], `${s}@test.local`]); await db.query('update public.members set user_id=$1 where seat=$2', [uid[s], s]); }
  await db.exec("insert into public.tasks (code, title, owners, priority, due_day) values ('01','Receive licence','{C}','P0',15),('04','Open account','{C}','P0',15); insert into public.task_dependencies select a.id, b.id from public.tasks a, public.tasks b where a.code='04' and b.code='01'");
});

test('three seats exist, and the private plan loads when it is present', async () => {
  assert.equal((await as('A', 'select 1 from members')).length, 3);
  if (!existsSync('private/plan.sql')) return; const full = new PGlite();
  for (const f of ['supabase/local/00_supabase_shim', 'supabase/migrations/0001_core', 'supabase/migrations/0002_rules', 'supabase/migrations/0003_seats', 'private/plan']) await full.exec(readFileSync(`${f}.sql`, 'utf8'));
  assert.deepEqual((await full.query('select (select count(*)::int from tasks) t, (select count(*)::int from phases) p')).rows, [{ t: 32, p: 6 }]); await full.close();
});
test('every public table has row-level security', async () => { const r = await db.query("select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and not relrowsecurity"); assert.deepEqual(r.rows, []); });
test('a signed-in stranger sees nothing and cannot write', async () => {
  for (const t of ['tasks', 'ledger', 'members', 'audit_log', 'settings', 'votes', 'files', 'contributions', 'enquiries']) assert.equal((await as('X', `select 1 from ${t}`)).length, 0, t);
  await fails(as('X', "insert into customers(name) values ('x')"), /row-level security/);
});
test('a public visitor can read only the catalogue', async () => { for (const t of ['tasks', 'ledger', 'products', 'enquiries', 'members']) await fails(as('anon', `select 1 from ${t}`), /permission denied/); assert.equal((await as('anon', 'select * from catalogue')).length, 0); });
test('nobody can delete, or touch the audit log', async () => { await fails(as('A', 'delete from tasks'), /permission denied/); await fails(as('A', 'delete from audit_log'), /permission denied/); await fails(as('A', "update audit_log set action='x'"), /permission denied/); await fails(as('A', "insert into audit_log(table_name,action) values('x','x')"), /permission denied/); });
test('all three must approve; two is not enough', async () => {
  const d = await one('A', "insert into decisions(title,detail,category,rule,status) values('Budget','2027','annual_budget','one_other','approved') returning *"); assert.equal(d.status, 'open'); assert.equal((d as unknown as { rule: string }).rule, 'all_three');
  const v = (w: Who) => as(w, "insert into votes(decision_id,choice) values($1,'approve')", [d.id]); const st = async () => (await one('A', 'select * from decisions where id=$1', [d.id])).status;
  await v('A'); await v('B'); assert.equal(await st(), 'open'); await fails(as('A', "update decisions set status='approved' where id=$1", [d.id]), /votes only/); await fails(as('A', "update decisions set title='x' where id=$1", [d.id]), /Voting has started/);
  await fails(v('B'), /duplicate key/); await fails(as('B', "insert into votes(decision_id,member_id,choice) select $1,id,'approve' from members where seat='C'", [d.id]), /row-level security/);
  await v('C'); assert.equal(await st(), 'approved');
});
test('one rejection stops an all-three decision', async () => { const d = await one('A', "insert into decisions(title,detail,category) values('Loan','x','borrowing') returning *"); await as('B', "insert into votes(decision_id,choice) values($1,'reject')", [d.id]); assert.equal((await one('A', 'select * from decisions where id=$1', [d.id])).status, 'rejected'); await fails(as('C', "insert into votes(decision_id,choice) values($1,'approve')", [d.id]), /closed/); });
test('payments: preparer cannot approve, and approved entries are locked', async () => {
  const e = await one('C', "insert into ledger(kind,division,category,description,amount,status) values('expense','shared','bank','Fee',100,'approved') returning *"); assert.equal(e.status, 'submitted');
  await fails(as('C', "update ledger set status='approved' where id=$1", [e.id]), /another shareholder/); await fails(as('A', 'update ledger set amount=1 where id=$1', [e.id]), /Only the person who prepared/);
  await as('A', "update ledger set status='approved' where id=$1", [e.id]); await fails(as('C', 'update ledger set amount=999 where id=$1', [e.id]), /waiting for approval/); await as('C', "update ledger set status='settled' where id=$1", [e.id]);
});
test('above the agreed limit a covering all-three decision is needed', async () => {
  await as('A', 'update settings set spend_threshold=5000'); const e = await one('C', "insert into ledger(kind,division,category,description,amount) values('expense','shared','other','Big',9000) returning *");
  await fails(as('A', "update ledger set status='approved' where id=$1", [e.id]), /agreed limit/);
  const d = await one('C', "insert into decisions(title,detail,category,amount) values('Big','x','large_spend',9000) returning *"); for (const w of ['A', 'B', 'C'] as const) await as(w, "insert into votes(decision_id,choice) values($1,'approve')", [d.id]);
  await as('C', 'update ledger set decision_id=$2 where id=$1', [e.id, d.id]); await as('A', "update ledger set status='approved' where id=$1", [e.id]);
});
test('tasks: blocked needs detail; completion needs evidence, dependencies and a second person', async () => {
  const t = await one('C', "select * from tasks where code='04'"); await fails(as('C', "update tasks set status='blocked' where id=$1", [t.id]), /blocked task needs/); await fails(as('C', "update tasks set status='review' where id=$1", [t.id]), /evidence/);
  await as('C', "update tasks set status='review', evidence='letter' where id=$1", [t.id]); await fails(as('C', "update tasks set status='completed' where id=$1", [t.id]), /Another person/); await fails(as('A', "update tasks set status='completed' where id=$1", [t.id]), /Finish these first: 01/);
  await as('C', "update tasks set status='review', evidence='licence.pdf' where code='01'"); await as('A', "update tasks set status='completed' where code='01'"); await as('A', "update tasks set status='completed' where id=$1", [t.id]);
  await fails(as('A', "insert into task_dependencies select a.id,b.id from tasks a, tasks b where a.code='01' and b.code='04'"), /wait for each other/);
});
test('suppliers and purchase orders follow prepare and verify', async () => {
  const s = await one('B', "insert into suppliers(name,verification) values('Test','verified') returning *"); await fails(as('B', "update suppliers set verification='verified', evidence='x' where id=$1", [s.id]), /another person/);
  const po = await one('B', "insert into purchase_orders(number,supplier_id,description,amount) values('PO1',$1,'x',10) returning *", [s.id]); await fails(as('C', "update purchase_orders set status='approved' where id=$1", [po.id]), /not been verified/);
  await as('C', "update suppliers set verification='verified', evidence='licence' where id=$1", [s.id]); await fails(as('B', "update purchase_orders set status='approved' where id=$1", [po.id]), /another shareholder/); await as('C', "update purchase_orders set status='approved' where id=$1", [po.id]); await fails(as('B', "update purchase_orders set status='delivered' where id=$1", [po.id]), /inspection/);
});
test('contributions need another shareholder', async () => { const c = await one('B', "insert into contributions(seat,amount,kind) values('A',1000,'cash') returning *"); await fails(as('A', "update contributions set status='confirmed' where id=$1", [c.id]), /Another shareholder/); await fails(as('B', "update contributions set status='confirmed' where id=$1", [c.id]), /Another shareholder/); await as('C', "update contributions set status='confirmed' where id=$1", [c.id]); });
test('catalogue needs proof of fit and never shows cost', async () => {
  await fails(as('B', "insert into products(sku,name,manufacturer,grade,category,oem_number,published) values('T1','Filter','T','OEM','filtration','TEST-1',true)"), /Before publishing/);
  await as('B', "insert into products(sku,name,manufacturer,grade,category,oem_number,cost,fits,source_note,published) values('T1','Filter','T','OEM','filtration','TEST-1',5,'M','cat p1',true)"); const r = await as('anon', 'select * from catalogue'); assert.equal(r.length, 1); assert.ok(!('cost' in r[0]) && !('price' in r[0]));
});
test('authorship cannot be forged and changes are logged', async () => {
  const c = (await as<{ id: string; created_by: string }>('B', "insert into customers(name,created_by) select 'Forged', id from members where seat='A' returning *"))[0]; const b = (await as<{ id: string }>('B', "select id from members where seat='B'"))[0]; assert.equal(c.created_by, b.id);
  await as('A', "update customers set name='Renamed' where id=$1", [c.id]); const l = await as<{ changes: { name: string[] } }>('C', "select changes from audit_log where row_id=$1 and action='update'", [c.id]); assert.deepEqual(l[0].changes.name, ['Forged', 'Renamed']);
});
