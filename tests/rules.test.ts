import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
/** Every migration in order, so a new numbered file is tested without editing this list. */
const MIGRATIONS = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort().map((f) => `migrations/${f.slice(0, -4)}`);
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
  for (const f of ['local/00_supabase_shim', ...MIGRATIONS]) await db.exec(readFileSync(`supabase/${f}.sql`, 'utf8'));
  for (const s of ['A', 'B', 'C', 'X'] as const) { await db.query('insert into auth.users values ($1,$2)', [uid[s], `${s}@test.local`]); await db.query('update public.members set user_id=$1 where seat=$2', [uid[s], s]); }
  await db.exec("insert into public.tasks (code, title, owners, priority, due_day) values ('01','Receive licence','{C}','P0',15),('04','Open account','{C}','P0',15); insert into public.task_dependencies select a.id, b.id from public.tasks a, public.tasks b where a.code='04' and b.code='01'");
});

test('three seats exist, and the private plan loads when it is present', async () => {
  assert.equal((await as('A', 'select 1 from members')).length, 3);
  if (!existsSync('private/plan.sql')) return; const full = new PGlite();
  for (const f of ['supabase/local/00_supabase_shim', ...MIGRATIONS.map((m) => `supabase/${m}`), 'private/plan']) await full.exec(readFileSync(`${f}.sql`, 'utf8'));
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
type Setup = { id: string; status: string; round: number };
const setup = async (id: string) => (await as<Setup>('A', 'select id, status, round from setup_items where id=$1', [id]))[0];
const item = (w: Who, title: string, extra = '') => as<Setup>(w, `insert into setup_items(title,area,owners${extra ? ',confirm_rule' : ''}) values($1,'legal','{A}'${extra ? `,'${extra}'` : ''}) returning *`, [title]).then((r) => r[0]);
test('setup items start open and cannot be closed by a status change', async () => {
  const i = (await as<Setup>('A', "insert into setup_items(title,area,owners,status,round) values('Licence','legal','{A}','completed',9) returning *"))[0]; assert.equal(i.status, 'pending'); assert.equal(i.round, 0);
  await fails(as('B', "update setup_items set status='completed' where id=$1", [i.id]), /other shareholders confirm/); await fails(as('B', "update setup_items set status='not_required' where id=$1", [i.id]), /other shareholders confirm/);
  await fails(as('A', "update setup_items set status='review' where id=$1", [i.id]), /evidence first/); await fails(as('A', 'update setup_items set archived_at=now() where id=$1', [i.id]), /stay on record/);
  await fails(as('A', "update setup_items set status='blocked' where id=$1", [i.id]), /blocked item needs/); await fails(as('A', "update setup_items set official_url='javascript:alert(1)' where id=$1", [i.id]), /check constraint/);
  for (const w of ['A', 'B', 'C'] as const) await as(w, 'update setup_items set owners=$2 where id=$1', [i.id, `{${w}}`]);
});
test('setup items close with evidence and another shareholder, never the one who submitted', async () => {
  const i = await item('A', 'Bank account'); await as('A', "update setup_items set status='review', evidence='Letter from the bank' where id=$1", [i.id]);
  await fails(as('A', 'insert into setup_confirmations(item_id) values($1)', [i.id]), /You submitted this/); await fails(as('X', 'insert into setup_confirmations(item_id) values($1)', [i.id]), /./);
  await fails(as('B', "insert into setup_confirmations(item_id,member_id) select $1, id from members where seat='C'", [i.id]), /permission denied/); await as('B', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'completed');
  await fails(as('A', "update setup_items set evidence='other' where id=$1", [i.id]), /Reopen/); await as('A', "update setup_items set expires_on='2030-01-01' where id=$1", [i.id]); assert.equal((await setup(i.id)).status, 'completed');
  await as('A', "update setup_items set status='in_progress' where id=$1", [i.id]); await as('A', "update setup_items set status='review' where id=$1", [i.id]); assert.equal((await setup(i.id)).status, 'review');
  const log = await as<{ changes: object }>('C', "select changes from audit_log where row_id=$1 and changes ? 'confirmation'", [i.id]); assert.equal(log.length, 1);
});
test('all-three items need both others, and changed evidence cancels earlier confirmations', async () => {
  const i = await item('A', 'Shareholder agreement', 'all_three'); await as('A', "update setup_items set status='review', evidence='v1' where id=$1", [i.id]); await as('B', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'review');
  await as('A', "update setup_items set evidence='v2' where id=$1", [i.id]); await as('C', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'review');
  await as('B', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'completed');
});
test('whoever changes evidence under review cannot confirm it', async () => {
  const i = await item('A', 'Edited'); await as('A', "update setup_items set status='review', evidence='v1' where id=$1", [i.id]); await as('B', "update setup_items set evidence='mine' where id=$1", [i.id]);
  await fails(as('B', 'insert into setup_confirmations(item_id) values($1)', [i.id]), /You submitted this/); await as('A', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'completed');
});
test('setup dependencies block closing, can be removed, and are kept in the history', async () => {
  const a = await item('A', 'First'), b = await item('A', 'Second'); await as('A', 'insert into setup_dependencies values($1,$2)', [b.id, a.id]); await fails(as('A', 'insert into setup_dependencies values($1,$2)', [a.id, b.id]), /wait for each other/);
  await as('A', "update setup_items set status='review', evidence='x' where id=$1", [b.id]); await fails(as('B', 'insert into setup_confirmations(item_id) values($1)', [b.id]), /Finish these first: First/);
  await as('C', 'delete from setup_dependencies where item_id=$1', [b.id]); await as('B', 'insert into setup_confirmations(item_id) values($1)', [b.id]); assert.equal((await setup(b.id)).status, 'completed');
  assert.equal((await as('C', "select 1 from audit_log where row_id=$1 and changes ? 'waits_for'", [b.id])).length, 2);
});
test('an uploaded document counts as evidence and stays with its item', async () => {
  const i = await item('C', 'Certificate'); const f = (await as<{ id: string }>('C', "insert into files(name,mime,size,path,folder,setup_id) values('cert.pdf','application/pdf',10,'setup-test','corporate',$1) returning id", [i.id]))[0]; await as('C', "update setup_items set status='review' where id=$1", [i.id]);
  await fails(as('C', 'update files set setup_id=null where id=$1', [f.id]), /stays with the item/); await fails(as('C', 'update files set archived_at=now() where id=$1', [f.id]), /stays on record/); await as('A', 'insert into setup_confirmations(item_id) values($1)', [i.id]); assert.equal((await setup(i.id)).status, 'completed');
  for (const t of ['setup_items', 'setup_dependencies', 'setup_confirmations']) assert.equal((await as('X', `select 1 from ${t}`)).length, 0, t);
});

type Row = Record<string, string>;
const ins = async (w: Who, sql: string, p: unknown[] = []) => (await as<Row>(w, `${sql} returning *`, p))[0];
const passed = async (category: string, amount: number) => { const d = await ins('C', `insert into decisions(title,detail,category,amount) values('Vote','x','${category}',${amount})`); for (const w of ['A', 'B', 'C'] as const) await as(w, "insert into votes(decision_id,choice) values($1,'approve')", [d.id]); return d.id; };
const supplier = async () => { const s = await ins('B', "insert into suppliers(name,evidence) values('Checked','licence')"); await as('C', "update suppliers set verification='verified' where id=$1", [s.id]); return s.id; };
const order = (id: string, n: string, amount = 10) => ins('B', `insert into purchase_orders(number,supplier_id,description,amount) values('${n}',$1,'x',${amount})`, [id]);
test('a cancelled order is final and an order moves one step at a time', async () => {
  const s = await supplier(); const a = await order(s, 'S1'); await as('B', "update purchase_orders set status='cancelled' where id=$1", [a.id]); for (const to of ['approved', 'ordered']) await fails(as('B', `update purchase_orders set status='${to}' where id=$1`, [a.id]), /closed/);
  const b = await order(s, 'S2'); await fails(as('A', 'update purchase_orders set amount=999999 where id=$1', [b.id]), /Only the person who prepared/); await as('A', "update purchase_orders set status='approved' where id=$1", [b.id]);
  await fails(as('B', "update purchase_orders set number='ZZ' where id=$1", [b.id]), /cannot be edited/); await fails(as('B', 'update purchase_orders set archived_at=now() where id=$1', [b.id]), /cannot be edited/); await fails(as('B', "update purchase_orders set status='received' where id=$1", [b.id]), /one step/);
  for (const to of ['ordered', 'received', 'inspected']) await as('B', `update purchase_orders set status='${to}', inspection='ok' where id=$1`, [b.id]); await as('B', "update purchase_orders set status='delivered' where id=$1", [b.id]);
});
test('nobody can alter a contribution another person recorded', async () => { const c = await ins('A', "insert into contributions(seat,amount,kind) values('A',1000,'cash')"); await fails(as('B', 'update contributions set amount=1 where id=$1', [c.id]), /Only the person who recorded/); await fails(as('B', "update contributions set amount=1, status='confirmed' where id=$1", [c.id]), /Only the person who recorded/); await as('B', "update contributions set status='confirmed' where id=$1", [c.id]); });
test('the spending limit needs all three to go up, covers orders, and each decision is spent once', async () => {
  const limit = (w: Who, v: string) => as(w, `update settings set spend_threshold=${v}`); await limit('A', '5000'); await fails(limit('A', 'null'), /not removed/); await fails(limit('A', '900000'), /All three/); await passed('spending_limit', 6000); await fails(limit('A', '900000'), /All three/); await limit('A', '6000');
  assert.ok((await as('B', "select 1 from audit_log where table_name='settings'")).length >= 2);
  const s = await supplier(); const big = await order(s, 'L1', 9000); await fails(as('A', "update purchase_orders set status='approved' where id=$1", [big.id]), /agreed limit/);
  const d = await passed('large_spend', 9000); await as('B', 'update purchase_orders set decision_id=$2 where id=$1', [big.id, d]); await as('A', "update purchase_orders set status='approved' where id=$1", [big.id]);
  const pay = async (amount: number) => { const e = await ins('C', `insert into ledger(kind,division,category,description,amount,decision_id) values('expense','shared','other','Big',${amount},$1)`, [d]); return as('A', "update ledger set status='approved' where id=$1", [e.id]); }; await pay(9000); await fails(pay(9000), /already used/); await fails(pay(100), /already used/);
});
test('only the person who raised a decision edits it, and nobody after voting starts', async () => {
  const d = await ins('A', "insert into decisions(title,detail,category) values('Cap','x','capital')"); await fails(as('B', 'update decisions set archived_at=now() where id=$1', [d.id]), /Only the person who raised/); await as('A', "update decisions set closes_on='2099-01-01' where id=$1", [d.id]);
  await as('A', "insert into votes(decision_id,choice) values($1,'approve')", [d.id]); for (const w of ['A', 'B'] as const) await fails(as(w, "update decisions set closes_on='2020-01-01' where id=$1", [d.id]), /Voting has started/);
});
test('changing a verified supplier sends it back, and the editor cannot verify it', async () => {
  const id = await supplier(); await as('C', "update suppliers set terms='new bank' where id=$1", [id]); assert.equal((await as<Row>('A', 'select verification from suppliers where id=$1', [id]))[0].verification, 'in_review');
  await fails(as('C', "update suppliers set verification='verified' where id=$1", [id]), /another person/); await as('B', "update suppliers set verification='verified' where id=$1", [id]);
});
test('uploaded files cannot be swapped, and an all-three item cannot be lowered', async () => {
  const f = await ins('A', "insert into files(name,mime,size,path,folder) values('a.pdf','application/pdf',9,'swap-test','corporate')"); await fails(as('B', "update files set path='../x' where id=$1", [f.id]), /cannot be changed/); await fails(as('A', "update files set name='b.pdf' where id=$1", [f.id]), /cannot be changed/);
  const i = await item('A', 'Rule', 'all_three'); await fails(as('A', "update setup_items set confirm_rule='one_other' where id=$1", [i.id]), /cannot be lowered/);
});
test('a staff account cannot read money, files or history, or write', async () => {
  await db.query("insert into auth.users values ('00000000-0000-4000-8000-0000000000ee','staff@test.local')"); await db.query("insert into members(user_id,role,display_name) values('00000000-0000-4000-8000-0000000000ee','staff','Staff')"); const me = uid.X; (uid as Record<string, string>).X = '00000000-0000-4000-8000-0000000000ee';
  try { for (const t of ['ledger', 'contributions', 'files', 'audit_log']) assert.equal((await as('X', `select 1 from ${t}`)).length, 0, t); assert.ok((await as('X', 'select 1 from tasks')).length); await fails(as('X', "insert into customers(name) values('x')"), /row-level security/); } finally { (uid as Record<string, string>).X = me; }
});
test('every rule function looks up names in a fixed place', async () => { assert.deepEqual((await db.query("select proname from pg_proc where pronamespace='app'::regnamespace and proconfig is null")).rows, []); });
test('website requests from D1 are copied once, keep their reference and time, and only by a member', async () => {
  const r = { id: 'd1-req-1', no: 7, reference: 'OMX-2612-0007-ABC', created_at: '2026-12-20T08:00:00.000Z', kind: 'parts', name: 'Buyer', email: 'b@example.com', part_number: '123' };
  const f = [{ name: 'plate.jpg', mime: 'image/jpeg', size: 10, path: '6f1c2b9e-0000-4000-8000-00000000d1f1' }, { name: 'forged', mime: 'text/plain', size: 10, path: '../other-bucket/secret' }]; // the second is skipped: not a key the site makes
  const imp = (w: Who) => as<{ id: string }>(w, 'select app.import_enquiry($1::jsonb, $2::jsonb) id', [JSON.stringify(r), JSON.stringify(f)]);
  await fails(imp('X'), /not allowed/);
  const [a] = await imp('B'); const [b] = await imp('C'); assert.equal(a.id, b.id);
  const e = await one('A', 'select reference, created_at::text t, created_by, source_no from enquiries where id=$1', [a.id]) as unknown as { reference: string; t: string; created_by: string | null; source_no: string };
  assert.equal(e.reference, r.reference); assert.match(e.t, /^2026-12-20 08:00:00/); assert.equal(e.created_by, null); assert.equal((await as('A', 'select 1 from files where enquiry_id=$1', [a.id])).length, 1);
  assert.equal((await as<{ n: string }>('A', 'select app.imported_upto()::text n'))[0].n, '7');
  await fails(as('B', 'select app.import_enquiry($1::jsonb)', [JSON.stringify({ ...r, id: 'd1-req-future', no: 8, created_at: '2099-01-01T00:00:00Z' })]), /in the future/);
  await fails(as('A', "update enquiries set reference='OMX-FAKE', source_id='x' where id=$1", [a.id]), /permission denied/); await as('A', "update enquiries set status='in_progress' where id=$1", [a.id]); const after = await one('A', 'select reference, source_id, status from enquiries where id=$1', [a.id]) as unknown as Record<string, string>;
  assert.deepEqual([after.reference, after.source_id, after.status], [r.reference, 'd1-req-1', 'in_progress']);
  await fails(as('A', "insert into enquiries(kind,name,email,source_id,reference) values('parts','x','x@x.x','fake','OMX-1')"), /permission denied/);
});
test('a lost authenticator is reset only when a second owner agrees', async () => {
  const B = (await one('A', "select id from members where seat='B'")).id, A = (await one('A', "select id from members where seat='A'")).id;
  await fails(as('A', 'insert into mfa_resets(member_id, reason) values($1, $2)', [A, 'my own']), /another owner/);
  await fails(as('X', 'insert into mfa_resets(member_id, reason) values($1, $2)', [B, 'lost phone']), /row-level security/);
  const r = await one('A', 'insert into mfa_resets(member_id, reason) values($1, $2) returning id', [B, 'lost phone']);
  await fails(as('A', 'update mfa_resets set confirmed_by=$2 where id=$1', [r.id, A]), /second owner/);
  await fails(as('B', 'update mfa_resets set confirmed_by=$2 where id=$1', [r.id, B]), /second owner/);
  await fails(as('C', 'update mfa_resets set confirmed_by=$2 where id=$1', [r.id, A]), /own name/);
  await fails(as('C', 'update mfa_resets set done_at=now() where id=$1', [r.id]), /permission denied/);
  await fails(as('A', 'select app.finish_mfa_reset($1)', [r.id]), /not agreed by you/);
  const C = (await one('C', "select id from members where seat='C'")).id; await as('C', 'update mfa_resets set confirmed_by=$2 where id=$1', [r.id, C]);
  assert.equal((await as<{ u: string }>('C', 'select app.mfa_reset_user($1) u', [r.id]))[0].u, uid.B); assert.equal((await as<{ u: string | null }>('A', 'select app.mfa_reset_user($1) u', [r.id]))[0].u, null);
  assert.equal((await as<{ u: string }>('C', 'select app.finish_mfa_reset($1) u', [r.id]))[0].u, uid.B);
  await fails(as('C', 'select app.finish_mfa_reset($1)', [r.id]), /not agreed by you/);
  assert.equal((await as('X', 'select 1 from mfa_resets')).length, 0);
});
// --- work log ---
/** Two staff accounts. Seat X is switched to one of them for each statement, as in the staff test above. */
const STAFF = { S1: '00000000-0000-4000-8000-0000000000d1', S2: '00000000-0000-4000-8000-0000000000d2' };
let staffMade: Promise<void> | null = null;
const makeStaff = () => (staffMade ??= (async () => { for (const [k, id] of Object.entries(STAFF)) { await db.query('insert into auth.users values ($1,$2)', [id, `${k}@test.local`]); await db.query("insert into members(user_id,role,display_name) values($1,'staff',$2)", [id, `Staff ${k}`]); } })());
async function asStaff<T = Row>(s: keyof typeof STAFF, sql: string, p: unknown[] = []): Promise<T[]> { await makeStaff(); const me = uid.X; (uid as Record<string, string>).X = STAFF[s]; try { return await as<T>('X', sql, p); } finally { (uid as Record<string, string>).X = me; } }
const DAY = (n: number) => `((now() at time zone 'Asia/Dubai')::date - ${n})`;
const memberOf = async (user: string) => (await db.query<{ id: string }>('select id from members where user_id=$1', [user])).rows[0].id;
const logs: Record<string, string> = {};
test('work log: staff X writes, edits and submits their own log', async () => {
  const [l] = await asStaff('S1', "insert into work_logs(done, hours, status, reviewed_by) values('Called two suppliers', 7.5, 'reviewed', null) returning *"); logs.S1 = l.id;
  assert.equal(l.member_id, await memberOf(STAFF.S1)); assert.equal(l.status, 'draft'); assert.equal(l.hours, '7.50');
  assert.equal((await asStaff('S1', "update work_logs set done='Called two suppliers and one customer', tomorrow='Follow up' where id=$1 returning id", [l.id])).length, 1);
  assert.equal((await asStaff('S1', "update work_logs set status='submitted' where id=$1 returning status", [l.id]))[0].status, 'submitted');
  assert.equal((await asStaff('S1', "update work_logs set hours=8 where id=$1 returning id", [l.id])).length, 1, 'submitted stays editable by the author');
  await fails(asStaff('S1', `insert into work_logs(done, hours, log_date) values('Too long a day', 25, ${DAY(3)})`), /check constraint/);
});
test('work log: staff X cannot write a log for someone else or edit another person\'s', async () => {
  const [l2] = await asStaff('S2', "insert into work_logs(done) values('Stock count') returning *"); logs.S2 = l2.id;
  await fails(asStaff('S1', `insert into work_logs(member_id, done, log_date) values($1, 'Fake', ${DAY(1)})`, [await memberOf(STAFF.S2)]), /own work log|row-level security/);
  await fails(asStaff('S1', `insert into work_logs(member_id, done, log_date) values($1, 'Fake', ${DAY(1)})`, [await memberOf(uid.A)]), /own work log|row-level security/);
  assert.equal((await asStaff('S1', "update work_logs set done='changed by S1' where id=$1 returning id", [l2.id])).length, 0);
  assert.equal((await asStaff('S1', "update work_logs set member_id=$2 where id=$1 returning member_id", [logs.S1, await memberOf(STAFF.S2)]))[0].member_id, await memberOf(STAFF.S1), 'the author cannot be changed');
  await fails(as('A', "update work_logs set done='changed by A' where id=$1", [l2.id]), /Only the person who wrote/);
  assert.equal((await as<Row>('A', 'select done from work_logs where id=$1', [l2.id]))[0].done, 'Stock count');
});
test('work log: staff X cannot read other people\'s logs or their comments', async () => {
  const [la] = await as<Row>('A', "insert into work_logs(done) values('Bank meeting') returning *"); logs.A = la.id;
  assert.deepEqual((await asStaff('S1', 'select id from work_logs')).map((r) => r.id), [logs.S1]);
  assert.equal((await as('B', 'select 1 from work_logs')).length, 3, 'shareholders see every log');
  await as('A', "insert into comments(table_name,row_id,body) values('work_logs',$1,'Which count?')", [logs.S2]);
  assert.equal((await asStaff('S1', "select 1 from comments where table_name='work_logs'")).length, 0);
  assert.equal((await asStaff('S2', "select 1 from comments where table_name='work_logs' and row_id=$1", [logs.S2])).length, 1);
  await fails(asStaff('S1', "insert into comments(table_name,row_id,body) values('work_logs',$1,'x')", [logs.S2]), /row-level security/);
  await fails(asStaff('S1', "insert into comments(table_name,row_id,body) select 'ledger', id, 'x' from tasks limit 1"), /row-level security/);
  await asStaff('S1', "insert into comments(table_name,row_id,body) values('work_logs',$1,'Done')", [logs.S1]); assert.equal((await as('B', 'select 1 from comments where row_id=$1', [logs.S1])).length, 1);
  await fails(as('A', "insert into comments(table_name,row_id,body) values('payroll',$1,'x')", [logs.S1]), /check constraint/);
});
test('work log: the author cannot review their own log, and staff cannot review', async () => {
  await as('A', "update work_logs set status='submitted' where id=$1", [logs.A]);
  await fails(as('A', "update work_logs set status='reviewed' where id=$1", [logs.A]), /another shareholder/);
  await fails(asStaff('S1', "update work_logs set status='reviewed' where id=$1", [logs.S1]), /Only a shareholder/);
  await fails(asStaff('S1', "update work_logs set status='returned', review_note='x' where id=$1", [logs.S1]), /Only a shareholder/);
  await fails(as('B', "update work_logs set status='reviewed' where id=$1", [logs.S2]), /Only a submitted log/);
  assert.equal((await as<Row>('B', "update work_logs set status='reviewed' where id=$1 returning reviewed_by", [logs.A]))[0].reviewed_by, await memberOf(uid.B));
});
test('work log: returning a log needs a note, and the author can then fix and resubmit it', async () => {
  await fails(as('B', "update work_logs set status='returned' where id=$1", [logs.S1]), /Say what needs to change/);
  await fails(as('B', "update work_logs set status='returned', review_note='  ' where id=$1", [logs.S1]), /Say what needs to change/);
  await fails(as('B', "update work_logs set status='returned', review_note='Add hours', done='rewritten' where id=$1", [logs.S1]), /cannot change what the log says/);
  await as('B', "update work_logs set status='returned', review_note='Which suppliers?' where id=$1", [logs.S1]);
  await asStaff('S1', "update work_logs set done='Called Supplier One and Supplier Two', review_note='erased' where id=$1", [logs.S1]);
  const r = (await asStaff('S1', "update work_logs set status='submitted' where id=$1 returning *", [logs.S1]))[0]; assert.equal(r.status, 'submitted'); assert.equal(r.review_note, 'Which suppliers?');
});
test('work log: a reviewed log is locked until another shareholder returns it', async () => {
  await as('C', "update work_logs set status='reviewed' where id=$1", [logs.S1]);
  await fails(asStaff('S1', "update work_logs set done='late edit' where id=$1", [logs.S1]), /locked/);
  await fails(asStaff('S1', "update work_logs set status='draft' where id=$1", [logs.S1]), /locked/);
  await fails(as('C', "update work_logs set hours=1 where id=$1", [logs.S1]), /locked/);
  await fails(as('A', "update work_logs set archived_at=now() where id=$1", [logs.S1]), /locked/);
  await fails(as('A', "update work_logs set status='returned', review_note='Which suppliers?' where id=$1", [logs.S1]), /Say what needs to change/);
  await as('A', "update work_logs set status='returned', review_note='Hours were 6, please correct' where id=$1", [logs.S1]);
  await asStaff('S1', "update work_logs set hours=6 where id=$1", [logs.S1]);
  assert.ok((await as('A', "select 1 from audit_log where table_name='work_logs' and row_id=$1", [logs.S1])).length >= 5, 'every step is in the history');
});
test('work log: a future date, a date too far back and a second log for the same day are refused', async () => {
  await fails(asStaff('S1', `insert into work_logs(done, log_date) values('Tomorrow', ${DAY(-1)})`), /future/);
  await fails(asStaff('S1', `insert into work_logs(done, log_date) values('Long ago', ${DAY(8)})`), /last 7 days/);
  await asStaff('S1', `insert into work_logs(done, log_date) values('Last week', ${DAY(7)})`);
  await fails(asStaff('S1', "insert into work_logs(done) values('Twice today')"), /already have a log/);
  await fails(asStaff('S2', `update work_logs set log_date=${DAY(-1)} where id=$1`, [logs.S2]), /future/);
});
test('work log: staff still cannot read the ledger or write anywhere else', async () => {
  for (const t of ['ledger', 'contributions', 'files', 'audit_log']) assert.equal((await asStaff('S1', `select 1 from ${t}`)).length, 0, t);
  await fails(asStaff('S1', "insert into ledger(kind,division,category,description,amount) values('expense','shared','other','x',1)"), /row-level security/);
  await fails(asStaff('S1', "insert into customers(name) values('x')"), /row-level security/);
  assert.equal((await asStaff('S1', "update tasks set title='x' returning id")).length, 0);
  await fails(asStaff('S1', 'delete from work_logs'), /permission denied/);
});
// --- agreements ---
let docs = 0;
/** The table hides the value from everyone's direct reads, so write with `returning id` as the app does and read back from agreement_list. */
const ag = async (w: Who, sql: string, p: unknown[] = []) => { const [r] = await as<Row>(w, `${sql} returning id`, p); return (await as<{ j: Row }>(w, 'select to_jsonb(l) j from agreement_list l where id=$1', [r.id]))[0].j; };
const agreement = async (w: Who, extra = '', cols = '') => { const c = await ins('A', "insert into customers(name) values('Agreement client')"); return ag(w, `insert into agreements(title,kind,customer_id${cols}) values('Supply terms','customer',$1${extra})`, [c.id]); };
const attach = (w: Who, id: string) => ins(w, "insert into files(name,mime,size,path,folder,agreement_id) values('signed.pdf','application/pdf',10,$2,'commercial',$1)", [id, `agreement-${++docs}`]);
const signedAgreement = async (renewal: string, starts: string, term = 12) => { const a = await agreement('A', `,'${renewal}','${starts}',${term},30`, ',renewal,starts_on,term_months,notice_days'); await attach('A', a.id); await as('A', "update agreements set status='in_review' where id=$1", [a.id]); await as('B', "update agreements set status='signed' where id=$1", [a.id]); return a.id; };
test('agreements: end date and notice deadline are worked out from the term and cannot drift', async () => {
  const a = await agreement('A', ",'2027-01-01',12,'2031-05-05',60", ',starts_on,term_months,ends_on,notice_days'); assert.deepEqual([a.ends_on, a.notice_by, a.party, a.status], ['2027-12-31', '2027-11-01', 'customer', 'draft']);
  const b = await ag('A', "update agreements set term_months=24, ends_on='2020-01-01' where id=$1", [a.id]); assert.deepEqual([b.ends_on, b.notice_by], ['2028-12-31', '2028-11-01']);
  const c = await ag('A', 'update agreements set term_months=null, ends_on=$2, notice_days=10 where id=$1', [a.id, '2027-06-30']); assert.deepEqual([c.ends_on, c.notice_by], ['2027-06-30', '2027-06-20']);
  await fails(as('A', "update agreements set renewal='auto_renew' where id=$1", [a.id]), /needs its term/); await fails(as('A', "update agreements set renewal='evergreen', term_months=12 where id=$1", [a.id]), /has no term/);
  await fails(as('A', "update agreements set party_name='Also them' where id=$1", [a.id]), /one counterparty/); await fails(as('A', "update agreements set term_months=6, starts_on=null where id=$1", [a.id]), /start date/);
});
test('agreements: signing needs the signed document, both dates and a shareholder who did not prepare it', async () => {
  const a = await agreement('A', ",'2027-01-01',12", ',starts_on,term_months'); await fails(as('A', "update agreements set status='signed' where id=$1", [a.id]), /draft to review/);
  await as('A', "update agreements set status='in_review' where id=$1", [a.id]); await fails(as('B', "update agreements set status='signed' where id=$1", [a.id]), /signed document first/);
  await attach('B', a.id); await fails(as('B', "update agreements set status='signed' where id=$1", [a.id]), /another shareholder/);
  await fails(as('C', "update agreements set status='signed', terms='changed while signing' where id=$1", [a.id]), /another shareholder/);
  const nodate = await agreement('A'); await attach('A', nodate.id); await as('A', "update agreements set status='in_review' where id=$1", [nodate.id]); await fails(as('B', "update agreements set status='signed' where id=$1", [nodate.id]), /start date/);
  const s = await ag('C', "update agreements set status='signed' where id=$1", [a.id]); const c = (await as<Row>('C', "select id from members where seat='C'"))[0]; assert.deepEqual([s.status, s.signed_by], ['signed', c.id]);
  assert.equal((await as('A', "select 1 from audit_log where row_id=$1 and changes ? 'document'", [a.id])).length, 1);
});
test('agreements: a signed agreement and its documents are locked', async () => {
  const id = await signedAgreement('fixed', '2027-01-01'); await as('A', "update agreements set ends_on='2040-01-01' where id=$1", [id]); assert.equal((await as<Row>('A', 'select ends_on::text e from agreements where id=$1', [id]))[0].e, '2027-12-31'); const f = (await as<Row>('A', 'select id from files where agreement_id=$1', [id]))[0];
  for (const set of ["terms='new'", 'value=1', 'notice_days=5', 'term_months=36', "starts_on='2027-02-01'", "renewal='evergreen', term_months=null", 'archived_at=now()']) await fails(as('A', `update agreements set ${set} where id=$1`, [id]), /cannot be changed|stays on record/);
  await as('A', 'update agreements set remind_days=60 where id=$1', [id]); await fails(as('A', "update agreements set status='draft' where id=$1", [id]), /moves from draft/);
  await fails(as('A', 'update files set agreement_id=null where id=$1', [f.id]), /stays with the agreement/); await fails(as('A', 'update files set archived_at=now() where id=$1', [f.id]), /stays on record/);
});
test('agreements: terminating needs a reason and is final', async () => {
  const id = await signedAgreement('fixed', '2027-01-01'); await fails(as('A', "update agreements set status='terminated' where id=$1", [id]), /why the agreement ends/);
  await as('A', "update agreements set terminated_reason='Customer closed its fleet' where id=$1", [id]); const t = await ag('A', "update agreements set status='terminated' where id=$1", [id]); assert.equal(t.status, 'terminated'); assert.ok(t.terminated_on);
  for (const set of ["terminated_reason='other'", "status='signed'", 'remind_days=5', "terms='x'"]) await fails(as('B', `update agreements set ${set} where id=$1`, [id]), /final/);
  await fails(attach('A', id), /has ended/); const d = await agreement('A'); await fails(as('A', "update agreements set terminated_reason='x' where id=$1", [d.id]), /only on a signed/);
});
test('agreements: staff see agreements but never their value', async () => {
  const a = await agreement('A', ',125000', ',value'); await db.query("insert into auth.users values ('00000000-0000-4000-8000-0000000000ee','staff@test.local') on conflict do nothing"); await db.query("insert into members(user_id,role,display_name) values('00000000-0000-4000-8000-0000000000ee','staff','Staff') on conflict do nothing");
  assert.equal((await as<Row>('B', 'select value from agreement_list where id=$1', [a.id]))[0].value, '125000.00'); const me = uid.X; (uid as Record<string, string>).X = '00000000-0000-4000-8000-0000000000ee';
  try {
    await fails(as('X', 'select value from agreements'), /permission denied/); await fails(as('X', 'select * from agreements'), /permission denied/);
    const r = await as<Row>('X', 'select title, value from agreement_list where id=$1', [a.id]); assert.equal(r[0].title, 'Supply terms'); assert.equal(r[0].value, null); assert.equal((await as<Row>('X', 'select app.agreement_value($1) v', [a.id]))[0].v, null);
    await fails(as('X', "insert into agreements(title,kind,party_name) values('x','nda','y')"), /row-level security/); assert.equal((await as('X', 'update agreements set value=1 where id=$1 returning id', [a.id])).length, 0);
  } finally { (uid as Record<string, string>).X = me; }
});
test('agreements: an automatic renewal rolls forward in the list instead of being edited by hand', async () => {
  const end = async (renewal: string, on: string) => (await as<Row>('A', "select app.agreement_period_end('2024-03-15', 12, '2025-03-14', $1, $2)::text e", [renewal, on]))[0].e;
  assert.equal(await end('auto_renew', '2026-12-25'), '2027-03-14'); assert.equal(await end('auto_renew', '2027-03-14'), '2027-03-14'); assert.equal(await end('auto_renew', '2027-03-15'), '2028-03-14'); assert.equal(await end('fixed', '2026-12-25'), '2025-03-14');
  const auto = await signedAgreement('auto_renew', '2020-01-01'), fixed = await signedAgreement('fixed', '2020-01-01');
  const row = async (id: string) => (await as<Row>('A', "select ends_on::text stored, ends::text ends, notice::text notice, standing, (ends >= (now() at time zone 'Asia/Dubai')::date) future from agreement_list where id=$1", [id]))[0];
  const a = await row(auto), f = await row(fixed); assert.equal(a.stored, '2020-12-31'); assert.equal(f.ends, '2020-12-31'); assert.equal(f.standing, 'ended');
  assert.equal(a.future, true); assert.match(a.ends, /-12-31$/); assert.notEqual(a.standing, 'ended'); assert.equal(Date.parse(a.ends) - Date.parse(a.notice), 30 * 864e5);
});
// --- inventory and margins (0009) ---
const S = 'S' as Who; const INV_STAFF = '00000000-0000-4000-8000-0000000000dd'; (uid as Record<string, string>).S = INV_STAFF;
const part = async (sku: string) => (await as<Row>('B', `insert into products(sku,name,manufacturer,grade,category,oem_number,cost,price) values('${sku}','Part ${sku}','T','OEM','filters','N-${sku}',5,20) returning id`))[0].id;
const move = (w: Who, product: string, kind: string, qty: number, extra: Record<string, unknown> = {}) => { const k = Object.keys(extra); return as<Row>(w, `insert into stock_movements(product_id,kind,quantity${k.map((x) => `,${x}`).join('')}) values($1,$2,$3${k.map((_, i) => `,$${i + 4}`).join('')}) returning id, quantity, stock_after`, [product, kind, qty, ...Object.values(extra)]).then((r) => r[0]); };
const stock = async (id: string) => (await as<Row>('A', 'select stock::text, avg_cost::text from products_read where id=$1', [id]))[0];
const quote = async (n: string, cost: number, price: number) => (await as<Row>('A', `insert into quotations(number,description,landed_cost,price,valid_until,status) values('${n}','x',${cost},${price},'2099-01-01','sent') returning id, status`))[0];
test('stock never goes below zero, and stock is moved only by the ledger', async () => {
  const p = await part('INV1'); await move('A', p, 'receipt', 5, { unit_cost: 10 });
  await fails(move('A', p, 'issue', 6), /Only 5 in stock/); await move('A', p, 'issue', 5); assert.equal((await stock(p)).stock, '0');
  await fails(move('A', p, 'adjustment', 1, { reason: 'damaged' }), /Only 0 in stock/);
  await fails(as('A', 'update products set stock=99 where id=$1', [p]), /permission denied/); await fails(as('A', 'update products set avg_cost=1 where id=$1', [p]), /permission denied/);
  await fails(as('B', "insert into products(sku,name,manufacturer,grade,category,oem_number,stock) values('INV9','x','T','OEM','f','N9',50)"), /permission denied/);
});
test('a receipt needs a unit cost, and a purchase order that was approved', async () => {
  const p = await part('INV2'); await fails(move('A', p, 'receipt', 3), /needs the unit cost/);
  const o = await order(await supplier(), 'INV-PO1'); await fails(move('A', p, 'receipt', 3, { unit_cost: 4, purchase_order_id: o.id }), /approved, ordered or received/);
  await as('A', "update purchase_orders set status='approved' where id=$1", [o.id]); const m = await move('A', p, 'receipt', 3, { unit_cost: 4, purchase_order_id: o.id }); assert.equal(m.stock_after, 3);
  await fails(move('X', p, 'receipt', 1, { unit_cost: 1 }), /row-level security/);
});
test('an adjustment needs a reason, and the reason sets the direction', async () => {
  const p = await part('INV3'); await fails(move('A', p, 'adjustment', 2), /needs a reason/); await fails(move('A', p, 'adjustment', 2, { reason: 'made_up' }), /reason from the list/);
  assert.equal((await move('A', p, 'adjustment', 2, { reason: 'found' })).quantity, 2); assert.equal((await move('A', p, 'adjustment', 1, { reason: 'damaged' })).quantity, -1); assert.equal((await stock(p)).stock, '1');
});
test('movements cannot be edited or deleted, only reversed once', async () => {
  const p = await part('INV4'); const m = await move('A', p, 'receipt', 4, { unit_cost: 2 });
  await fails(as('A', 'update stock_movements set quantity=40 where id=$1', [m.id]), /permission denied/); await fails(as('A', 'delete from stock_movements where id=$1', [m.id]), /permission denied/);
  await fails(db.query('update public.stock_movements set quantity=40 where id=$1', [m.id]), /cannot be changed/); await fails(db.query('delete from public.stock_movements where id=$1', [m.id]), /cannot be changed/);
  const rev = (note: string) => as<Row>('B', 'insert into stock_movements(product_id,kind,quantity,reverses_id,note) select product_id,kind,1,id,$2 from stock_movements where id=$1 returning quantity', [m.id, note]);
  await fails(rev(''), /Say why/); assert.equal((await rev('Typed twice'))[0].quantity, -4); assert.equal((await stock(p)).stock, '0'); await fails(rev('Again'), /already been reversed/);
});
test('average cost is weighted over two receipts and kept by issues', async () => {
  const p = await part('INV5'); await move('A', p, 'receipt', 10, { unit_cost: 5 }); await move('A', p, 'receipt', 10, { unit_cost: 8 }); assert.deepEqual(await stock(p), { stock: '20', avg_cost: '6.5000' });
  const out = await move('A', p, 'issue', 4); assert.equal((await as<Row>('A', 'select unit_cost from stock_movements_read where id=$1', [out.id]))[0].unit_cost, '6.5000'); assert.deepEqual(await stock(p), { stock: '16', avg_cost: '6.5000' });
  await move('A', p, 'receipt', 4, { unit_cost: 14.5 }); assert.equal((await stock(p)).avg_cost, '8.1000'); // (16 x 6.5 + 4 x 14.5) / 20
});
test('staff cannot read cost, price, margins or movement costs', async () => {
  await db.query("insert into auth.users values ($1,'staff2@test.local')", [INV_STAFF]); await db.query("insert into members(user_id,role,display_name) values($1,'staff','Staff two')", [INV_STAFF]);
  const p = await part('INV6'); await move('A', p, 'receipt', 2, { unit_cost: 3 }); const q = await quote('INV-Q0', 50, 100); await as('A', "insert into cost_lines(quotation_id,kind,amount) values($1,'goods',40)", [q.id]);
  for (const s of ['select cost from products', 'select price from products', 'select avg_cost from products', 'select * from products', 'select landed_cost from quotations', 'select price from quotations', 'select unit_cost from stock_movements']) await fails(as(S, s), /permission denied/);
  assert.ok((await as(S, 'select stock from products')).length); assert.ok((await as(S, 'select number from quotations')).length); assert.equal((await as<Row>(S, 'select count(*)::int n from quotations'))[0].n, (await as<Row>('A', 'select count(*)::int n from quotations'))[0].n);
  const r = (await as<Row>(S, 'select * from products_read where id=$1', [p]))[0]; assert.equal(r.stock, 2); assert.deepEqual([r.cost, r.price, r.avg_cost, r.stock_value], [null, null, null, null]);
  const qr = (await as<Row>(S, 'select * from quotations_read where id=$1', [q.id]))[0]; assert.deepEqual([qr.landed_cost, qr.price, qr.profit, qr.margin_pct, qr.markup_pct], [null, null, null, null, null]);
  assert.ok((await as<Row>(S, 'select unit_cost from stock_movements_read')).every((m) => m.unit_cost === null));
  for (const t of ['cost_lines', 'product_margins', 'margin_summary']) assert.equal((await as(S, `select 1 from ${t}`)).length, 0, t);
  assert.equal((await as<Row>('A', 'select cost from products_read where id=$1', [p]))[0].cost, '5.00'); assert.equal((await as('A', 'select 1 from margin_summary')).length, 1);
});
test('landed cost follows the cost lines once a quotation has any', async () => {
  const q = (await as<Row>('A', "insert into quotations(number,description,landed_cost,price,valid_until) values('INV-Q1','x',500,1000,'2099-01-01') returning id"))[0];
  const lc = async () => (await as<Row>('A', 'select landed_cost from quotations_read where id=$1', [q.id]))[0].landed_cost; assert.equal(await lc(), '500.00');
  await as('A', "insert into cost_lines(quotation_id,kind,amount) values($1,'goods',100)", [q.id]); const usd = (await as<Row>('B', "insert into cost_lines(quotation_id,kind,amount,currency,fx_rate) values($1,'freight',50,'USD',3.6725) returning id", [q.id]))[0];
  assert.equal(await lc(), '283.63'); await as('A', 'update quotations set landed_cost=1 where id=$1', [q.id]); assert.equal(await lc(), '283.63');
  await fails(as('A', "insert into cost_lines(quotation_id,kind,amount,fx_rate) values($1,'duty',5,2)", [q.id]), /check constraint/);
  await as('A', 'update cost_lines set archived_at=now() where id=$1', [usd.id]); assert.equal(await lc(), '100.00');
  assert.equal((await as<Row>('A', 'select margin_pct::text m, markup_pct::text k from quotations_read where id=$1', [q.id]))[0].k, '900.0');
});
test('a quotation below the minimum margin cannot be sent without an approved decision, and a sent one is frozen', async () => {
  const q = await quote('INV-Q2', 90, 100); assert.equal(q.status, 'draft');
  await as('A', 'update settings set min_margin=20'); await fails(as('A', "update quotations set status='sent' where id=$1", [q.id]), /below the agreed minimum of 20/);
  await fails(as('A', "update quotations set status='accepted' where id=$1", [q.id]), /Send the quotation/);
  const open = await ins('C', "insert into decisions(title,detail,category) values('Thin','x','major_contract')"); await as('A', 'update quotations set decision_id=$2 where id=$1', [q.id, open.id]); await fails(as('A', "update quotations set status='sent' where id=$1", [q.id]), /below the agreed minimum/);
  const d = await passed('major_contract', 0); await as('A', 'update quotations set decision_id=$2 where id=$1', [q.id, d]); await as('A', "update quotations set status='sent' where id=$1", [q.id]);
  await fails(as('A', 'update quotations set price=200 where id=$1', [q.id]), /frozen/); await fails(as('B', 'update quotations set landed_cost=1 where id=$1', [q.id]), /frozen/); await fails(as('A', 'update quotations set decision_id=null where id=$1', [q.id]), /frozen/);
  await fails(as('A', "insert into cost_lines(quotation_id,kind,amount) values($1,'freight',1)", [q.id]), /frozen/); await fails(as('A', "update quotations set status='draft' where id=$1", [q.id]), /cannot go back to draft/);
  await as('A', "update quotations set warranty='12 months' where id=$1", [q.id]); await as('A', "update quotations set status='accepted' where id=$1", [q.id]);
  const ok = await quote('INV-Q3', 50, 100); await as('A', "update quotations set status='sent' where id=$1", [ok.id]);
  const s = (await as<Row>('A', 'select won, margin_pct::text, markup_pct::text from margin_summary'))[0]; assert.ok(Number(s.won) >= 1); await fails(as('A', 'update settings set min_margin=null'), /All three shareholders/); await db.query('update settings set min_margin=null');
});
test('the public catalogue still shows no cost, price or stock', async () => {
  const r = await as<Row>('anon', 'select * from catalogue'); assert.ok(r.length); for (const k of ['cost', 'price', 'stock', 'avg_cost', 'reorder_level']) assert.ok(r.every((x) => !(k in x)), k);
  for (const t of ['products_read', 'quotations_read', 'stock_movements_read', 'cost_lines', 'stock_movements', 'margin_summary', 'product_margins']) await fails(as('anon', `select 1 from ${t}`), /permission denied/);
});

// --- sales orders, invoices and payments (0011) ---
const yr = String(new Date().getFullYear());
const customer = async () => (await ins('A', "insert into customers(name,address) values('Buyer LLC','Ajman')")).id;
const salesQuote = async (status: string, price = 1000) => { const c = await customer(); const [q] = await as<Row>('A', `insert into quotations(number,customer_id,description,landed_cost,price,valid_until) values('Q-'||gen_random_uuid(),$1,'Pumps',100,${price},current_date+30) returning id, customer_id`, [c]); for (const st of status === 'draft' ? [] : status === 'sent' ? ['sent'] : ['sent', status]) await as('A', `update quotations set status='${st}' where id=$1`, [q.id]); return q; };
const draft = (sub: string, rate = 5, extra = '', p: unknown[] = []) => ins('A', `insert into invoices(customer_id,division,description,subtotal,vat_rate${extra ? `,${extra}` : ''}) values((select id from customers limit 1),'automotive','Pumps',${sub},${rate}${p.length ? `,${p.map((_, i) => `$${i + 1}`).join(',')}` : ''})`, p);
const issue = async (w: Who, id: string) => { await as(w, "update invoices set status='issued' where id=$1", [id]); return one(w, 'select * from invoices where id=$1', [id]) as unknown as Promise<Row>; };
const inv = (id: string) => one('A', 'select * from invoices where id=$1', [id]) as unknown as Promise<Row>;
const pay = (w: Who, col: string, id: string, amount: string, ref = 'TT 1') => ins(w, `insert into payments(${col},amount,paid_on,method,reference) values($1,${amount},current_date,'bank_transfer',$2)`, [id, ref]);

test('a sales order is made only from an accepted quotation, once, and keeps its amount', async () => {
  const d = await salesQuote('sent'); await fails(as('A', 'insert into sales_orders(quotation_id) values($1)', [d.id]), /accepted quotation/);
  const q = await salesQuote('accepted', 2000); const so = await ins('A', "insert into sales_orders(quotation_id,amount,number) values($1,1,null)", [q.id]);
  assert.match(so.number, new RegExp(`^SO-${yr}-\\d{4}$`)); assert.equal(so.amount, '2000.00'); assert.equal(so.status, 'open'); assert.equal(so.customer_id, q.customer_id);
  await fails(as('A', 'insert into sales_orders(quotation_id) values($1)', [q.id]), /already has a sales order/);
  await fails(as('A', 'update sales_orders set amount=1 where id=$1', [so.id]), /keeps the customer/); await fails(as('A', "update sales_orders set status='invoiced' where id=$1", [so.id]), /follow the shipments/);
  await fails(as('A', "insert into sales_orders(quotation_id,number) values($1,'SO-1')", [(await salesQuote('accepted')).id]), /issued by the system/);
});
test('an order cannot be cancelled once a shipment exists, and shipments move forward only', async () => {
  const free = await ins('A', 'insert into sales_orders(quotation_id) values($1)', [(await salesQuote('accepted')).id]); await as('B', "update sales_orders set status='cancelled' where id=$1", [free.id]);
  await fails(as('A', 'insert into shipments(sales_order_id) values($1)', [free.id]), /cancelled or closed/);
  const so = await ins('A', 'insert into sales_orders(quotation_id) values($1)', [(await salesQuote('accepted')).id]); const s1 = await ins('A', "insert into shipments(sales_order_id,carrier,tracking,status) values($1,'Road','AWB1','delivered')", [so.id]);
  assert.equal(s1.status, 'preparing'); await fails(as('A', "update sales_orders set status='cancelled' where id=$1", [so.id]), /shipment exists/);
  await fails(as('A', "update shipments set status='delivered' where id=$1", [s1.id]), /forward only/); await as('A', "update shipments set status='shipped' where id=$1", [s1.id]);
  const st = async () => (await one('A', 'select status from sales_orders where id=$1', [so.id])).status; assert.equal(await st(), 'partly_shipped');
  await fails(as('A', "update shipments set status='preparing' where id=$1", [s1.id]), /forward only/); assert.ok((await one('A', 'select shipped_on from shipments where id=$1', [s1.id]) as unknown as Row).shipped_on);
  const s2 = await ins('A', "insert into shipments(sales_order_id,complete) values($1,true)", [so.id]); await as('A', "update shipments set status='shipped' where id=$1", [s2.id]); assert.equal(await st(), 'shipped');
  const i = await ins('A', "insert into invoices(sales_order_id,division,description,subtotal) values($1,'automotive','Pumps',1000)", [so.id]); await fails(issue('A', (await ins('A', "insert into invoices(sales_order_id,division,description,subtotal) values($1,'automotive','More',1)", [so.id])).id).then(() => issue('A', i.id)), /more than is left/);
});
test('invoice numbers are issued in sequence by the database and cannot be typed', async () => {
  await fails(as('A', "insert into invoices(number,customer_id,division,description,subtotal) values('INV-1',(select id from customers limit 1),'shared','x',10)"), /issued by the system/);
  const a = await draft('10'), b = await draft('20'); assert.equal(a.number, null); assert.equal(a.status, 'draft');
  const n1 = (await issue('A', a.id)).number, n2 = (await issue('B', b.id)).number; assert.match(n1, new RegExp(`^INV-${yr}-\\d{4}$`)); assert.equal(+n2.slice(-4), +n1.slice(-4) + 1);
  await fails(as('A', "update invoices set number='INV-9' where id=$1", [a.id]), /cannot be changed/); await fails(as('A', "select app.next_number('INV', current_date)"), /issued by the system/);
});
test('VAT is worked out in the database to the nearest fils', async () => {
  for (const [sub, rate, vat, total] of [['10.10', 5, '0.51', '10.61'], ['9.99', 5, '0.50', '10.49'], ['33.33', 5, '1.67', '35.00'], ['250', 0, '0.00', '250.00']] as const) { const r = await draft(sub, rate); assert.deepEqual([r.vat, r.total], [vat, total], sub); }
  const r = await draft('100'); await as('A', 'update invoices set vat=0, total=1 where id=$1', [r.id]); assert.deepEqual([(await inv(r.id)).vat, (await inv(r.id)).total], ['5.00', '105.00']);
});
test('an issued invoice is locked and is voided only with a reason and before any payment', async () => {
  const i = await issue('A', (await draft('100')).id); await fails(as('A', 'update invoices set subtotal=1 where id=$1', [i.id]), /cannot be changed/); await fails(as('A', "update invoices set paid_amount=105, status='paid' where id=$1", [i.id]), /Partly paid and paid follow/);
  const p = await pay('B', 'invoice_id', i.id, '5'); await fails(as('A', "update invoices set status='void', void_reason='typo' where id=$1", [i.id]), /has payments/);
  await fails(as('A', "update payments set status='void' where id=$1", [p.id]), /Say why/); await as('A', "update payments set status='void', void_reason='wrong invoice' where id=$1", [p.id]);
  await fails(as('A', "update invoices set status='void' where id=$1", [i.id]), /Say why/); await as('A', "update invoices set status='void', void_reason='typo' where id=$1", [i.id]); assert.equal((await inv(i.id)).status, 'void');
  await fails(as('A', "update invoices set status='issued' where id=$1", [i.id]), /stays void/); await fails(as('A', "update invoices set status='void', void_reason='x' where id=$1", [(await draft('1')).id]), /Archive it/);
});
test('payments cannot exceed the balance, move the status, and a void payment restores the balance', async () => {
  const i = await issue('A', (await draft('100')).id); assert.equal(i.total, '105.00');
  await fails(pay('A', 'invoice_id', i.id, '0'), /check constraint/); await fails(pay('A', 'invoice_id', i.id, '105.01'), /more than the balance due \(AED 105.00\)/);
  await fails(pay('A', 'invoice_id', i.id, '10', 'AE07 0331 2345 6789 0123 456'), /bank account or card/);
  const p1 = await pay('A', 'invoice_id', i.id, '50'); assert.equal(p1.status, 'recorded'); assert.match(p1.number, new RegExp(`^RCPT-${yr}-`)); assert.equal((await inv(i.id)).status, 'partly_paid');
  await fails(pay('B', 'invoice_id', i.id, '55.01'), /more than the balance due \(AED 55.00\)/); const p2 = await pay('B', 'invoice_id', i.id, '55'); assert.equal((await inv(i.id)).status, 'paid');
  await fails(pay('A', 'invoice_id', i.id, '0.01'), /not fully paid/);
  await as('C', "update payments set status='void', void_reason='bounced cheque' where id=$1", [p2.id]); const after = await inv(i.id); assert.deepEqual([after.status, after.paid_amount], ['partly_paid', '50.00']);
  await fails(as('A', 'update payments set amount=1 where id=$1', [p1.id]), /cannot be changed/); await fails(as('A', 'delete from payments where id=$1', [p1.id]), /permission denied/);
  await fails(as('A', "update payments set status='recorded' where id=$1", [p2.id]), /already closed|cannot go back/);
});
test('a payment out is recorded by one shareholder and approved by another', async () => {
  const s = await supplier(); const b = await ins('B', "insert into bills(supplier_id,supplier_ref,division,description,subtotal,bill_date) values($1,'SUP-77','automotive','Seals',200,current_date)", [s]);
  await fails(as('B', 'insert into payments(bill_id,amount,paid_on,method) values($1,10,current_date,$2)', [b.id, 'cash']), /recorded supplier bill/);
  await as('B', "update bills set status='issued' where id=$1", [b.id]); const bill = await one('B', 'select * from bills where id=$1', [b.id]) as unknown as Row; assert.match(bill.number, new RegExp(`^BILL-${yr}-`)); assert.equal(bill.total, '210.00');
  const p = await pay('B', 'bill_id', b.id, '200'); assert.deepEqual([p.direction, p.status], ['out', 'submitted']); assert.equal((await one('B', 'select status from bills where id=$1', [b.id])).status, 'issued');
  await fails(pay('C', 'bill_id', b.id, '10.01'), /more than the balance due \(AED 10.00\)/);
  await fails(as('B', "update payments set status='approved' where id=$1", [p.id]), /another shareholder/); await as('C', "update payments set status='approved' where id=$1", [p.id]);
  assert.deepEqual(Object.values(await one('B', 'select status, paid_amount from bills where id=$1', [b.id])), ['partly_paid', '200.00']);
  const p2 = await pay('C', 'bill_id', b.id, '10'); await as('A', "update payments set status='approved' where id=$1", [p2.id]); assert.equal((await one('B', 'select status from bills where id=$1', [b.id])).status, 'paid');
  const [{ lim }] = await as<{ lim: string | null }>('A', 'select spend_threshold::text lim from settings'); if (lim) {
    const big = await ins('B', `insert into bills(supplier_id,supplier_ref,division,description,subtotal,vat_rate,bill_date) values($1,'SUP-78','shared','Big',${+lim + 1},0,current_date)`, [s]); await as('B', "update bills set status='issued' where id=$1", [big.id]);
    const bp = await pay('B', 'bill_id', big.id, String(+lim + 1)); await fails(as('C', "update payments set status='approved' where id=$1", [bp.id]), /agreed limit/);
  }
});
test('a credit note cannot be more than what is left on the invoice', async () => {
  const i = await issue('A', (await draft('100')).id); await pay('A', 'invoice_id', i.id, '5');
  await fails(draft('1', 5, 'kind,credits_invoice_id', ['credit_note', (await draft('3')).id]), /Choose one that has been issued/);
  const big = await draft('100', 5, 'kind,credits_invoice_id', ['credit_note', i.id]); await fails(issue('A', big.id), /more than what is left on the invoice \(AED 100.00\)/);
  const cn = await issue('A', (await draft('50', 0, 'kind,credits_invoice_id', ['credit_note', i.id])).id); assert.match(cn.number, new RegExp(`^CN-${yr}-`)); assert.equal(cn.total, '52.50');
  const after = await inv(i.id); assert.deepEqual([after.credited_amount, after.status], ['52.50', 'partly_paid']); await fails(pay('A', 'invoice_id', i.id, '47.51'), /AED 47.50/);
  await fails(as('A', "update invoices set status='void', void_reason='x' where id=$1", [i.id]), /has payments|credit note/);
});
test('a tax invoice needs the company TRN when the company is VAT registered', async () => {
  try {
    await as('A', 'update settings set vat_registered=true, company_trn=null'); await fails(issue('A', (await draft('10')).id), /TRN is missing/);
    await fails(as('A', "update settings set company_trn='12345'"), /check constraint/); await as('A', "update settings set company_trn='100000000000003', company_address='Ajman Free Zone'");
    const i = await issue('A', (await draft('10')).id); const c = await one('A', 'select name from customers where id=$1', [i.customer_id]) as unknown as Row; assert.deepEqual([i.seller_trn, i.seller_address, i.buyer_name], ['100000000000003', 'Ajman Free Zone', c.name]); assert.equal(i.seller_vat_registered, true as unknown as string);
    await as('A', 'update settings set vat_registered=false'); await fails(issue('A', (await draft('10')).id), /not registered for VAT/); await issue('A', (await draft('10', 0)).id);
  } finally { await as('A', 'update settings set vat_registered=null, company_trn=null, company_address=null'); }
});
test('staff cannot read sales orders, invoices, bills, payments or the ageing', async () => {
  const staff = '00000000-0000-4000-8000-0000000000ec'; await db.query("insert into auth.users values ($1,'staff3@test.local')", [staff]); await db.query("insert into members(user_id,role,display_name) values($1,'staff','Staff three')", [staff]);
  const me = uid.X; (uid as Record<string, string>).X = staff;
  try {
    for (const t of ['sales_orders', 'invoices', 'bills', 'payments', 'ageing', 'pnl_lines']) { assert.ok((await as('A', `select 1 from ${t}`)).length, `owners see ${t}`); assert.equal((await as('X', `select 1 from ${t}`)).length, 0, t); }
    assert.ok((await as('X', 'select number from shipments')).length); await fails(as('X', "insert into payments(invoice_id,amount,paid_on,method) values((select id from invoices limit 1),1,current_date,'cash')"), /row-level security|not fully paid/);
  } finally { (uid as Record<string, string>).X = me; }
});

// --- fixes from the independent review ---
test('a supplier bill above the spending limit cannot be paid in small parts, or hidden under a small purchase order', async () => {
  const [{ lim }] = await as<{ lim: string | null }>('A', 'select spend_threshold::text lim from settings'); if (!lim) await db.query('update settings set spend_threshold=5000');
  const L = Number((await as<{ lim: string }>('A', 'select spend_threshold::text lim from settings'))[0].lim); const s = await supplier();
  const big = await ins('B', `insert into bills(supplier_id,supplier_ref,division,description,subtotal,vat_rate,bill_date) values($1,'SPLIT-1','shared','Big',${L * 3},0,current_date)`, [s]); await as('B', "update bills set status='issued' where id=$1", [big.id]);
  const part = await pay('B', 'bill_id', big.id, String(L - 1)); await fails(as('C', "update payments set status='approved' where id=$1", [part.id]), /agreed limit/);
  const po = await order(s, `PO-SMALL-${Date.now()}`, 100); await as('C', "update purchase_orders set status='approved' where id=$1", [po.id]);
  const over = await ins('B', `insert into bills(purchase_order_id,supplier_ref,division,description,subtotal,vat_rate,bill_date) values($1,'OVER-1','shared','Big',${L * 3},0,current_date)`, [po.id]);
  await fails(as('B', "update bills set status='issued' where id=$1", [over.id]), /more than the order amount/);
  const fits = await ins('B', "insert into bills(purchase_order_id,supplier_ref,division,description,subtotal,vat_rate,bill_date) values($1,'FITS-1','shared','Small',100,0,current_date)", [po.id]); await as('B', "update bills set status='issued' where id=$1", [fits.id]);
  if (!lim) await db.query('update settings set spend_threshold=null');
});
test('a quotation reaches accepted only by being sent, and accepted is final', async () => {
  const c = await customer(); const [q] = await as<Row>('A', "insert into quotations(number,customer_id,description,landed_cost,price,valid_until) values('Q-SIDE-'||gen_random_uuid(),$1,'x',900,1000,current_date+30) returning id", [c]);
  await as('A', "update quotations set status='expired' where id=$1", [q.id]); await fails(as('A', "update quotations set status='accepted' where id=$1", [q.id]), /cannot move from expired to accepted/);
  await as('A', "update quotations set status='sent' where id=$1", [q.id]); await as('A', "update quotations set status='accepted' where id=$1", [q.id]); await fails(as('A', "update quotations set status='declined' where id=$1", [q.id]), /cannot move from accepted/);
});
test('the minimum margin goes down only with a decision by all three', async () => {
  await db.query('update settings set min_margin=20'); await fails(as('A', 'update settings set min_margin=10'), /All three shareholders/); await as('A', 'update settings set min_margin=25'); await db.query('update settings set min_margin=null');
});
test('an invoice takes the VAT rate of its sales order, and the order cap is before VAT', async () => {
  const q = await salesQuote('accepted', 1000.10); const so = await ins('A', 'insert into sales_orders(quotation_id) values($1)', [q.id]);
  const a = await draft('500.05', 0, 'sales_order_id', [so.id]); assert.equal(a.vat_rate, 5); const b = await draft('500.05', 5, 'sales_order_id', [so.id]);
  await issue('A', a.id); await issue('A', b.id); assert.equal((await one('A', 'select status from sales_orders where id=$1', [so.id])).status, 'invoiced');
  const c = await draft('0.01', 5, 'sales_order_id', [so.id]); await fails(issue('A', c.id), /more than is left/);
  await as('B', "update sales_orders set status='closed' where id=$1", [so.id]); await fails(as('A', "update invoices set status='void', void_reason='x' where id=$1", [a.id]), /order is closed/);
});

// --- privacy of website requests (0013) ---
const get = async (w: Who, q: string, p: unknown[] = []) => (await as<Row>(w, q, p))[0];
const request = async (extra: Record<string, unknown> = {}) => { const id = `d1-priv-${Math.random().toString(36).slice(2)}`; const no = Math.floor(Math.random() * 1e9) + 1000;
  const r = { id, no, reference: `OMX-PRIV-${no}`, created_at: '2026-12-01T08:00:00Z', kind: 'parts', name: 'Private Person', email: 'person@example.com', phone: '+971500000000', message: 'my VIN is in the photo', vin: 'WVWZZZ1JZXW000001', privacy_version: '2026-12-25', ...extra };
  const [{ e }] = await as<{ e: string }>('A', 'select app.import_enquiry($1::jsonb, $2::jsonb) e', [JSON.stringify(r), JSON.stringify([{ name: 'person-photo.jpg', mime: 'image/jpeg', size: 9, path: crypto.randomUUID() }])]);
  await db.query('select app.import_privacy($1, $2::jsonb, $3::jsonb)', [e, JSON.stringify(r), JSON.stringify([{ id: `${id}-c1`, purpose: 'marketing', given: 1, notice_version: '2026-12-25', source: 'form' }])]); return { e, id }; };
test('a request erased on the website before its copy arrives is copied erased, with its file names', async () => {
  const id = `d1-late-${Math.random().toString(36).slice(2)}`, no = Math.floor(Math.random() * 1e9) + 1000;
  await db.query('select app.apply_erasures($1)', [[id]]); // the erasure is known first, as when a second page load applied it
  const [{ e }] = await as<{ e: string }>('A', 'select app.import_enquiry($1::jsonb, $2::jsonb) e', [JSON.stringify({ id, no, reference: `OMX-LATE-${no}`, kind: 'parts', name: 'Late Person', email: 'late@example.com', phone: '+971500000001', created_at: '2026-12-01T08:00:00Z' }), JSON.stringify([{ name: 'late-id-card.jpg', mime: 'image/jpeg', size: 9, path: crypto.randomUUID() }])]);
  const r = await get('A', 'select name, email, phone, erased_at from enquiries where id=$1', [e]); assert.deepEqual([r.name, r.email, r.phone, !!r.erased_at], ['[erased]', '[erased]', null, true]);
  assert.equal((await get('A', 'select name from files where enquiry_id=$1', [e])).name, '[erased]');
  const hist = JSON.stringify((await db.query('select changes from audit_log where row_id=$1', [e])).rows); assert.ok(!hist.includes('Late Person') && !hist.includes('late@example.com'));
  await fails(as('A', 'select * from app.erased_sources'), /permission denied/);
});
test('a request keeps the privacy notice version it was sent with, and its personal details are not edited by hand', async () => {
  const { e } = await request(); assert.equal((await get('A', 'select privacy_version v from enquiries where id=$1', [e])).v, '2026-12-25');
  assert.ok((await get('A', 'select privacy_imported_at t from enquiries where id=$1', [e])).t, 'import_privacy marks the copy finished, so a copy cut off before it is finished at the next sync');
  for (const c of ['privacy_imported_at=null', 'privacy_missing_at=now()']) await fails(as('A', `update enquiries set ${c} where id=$1`, [e]), /permission denied/);
  for (const c of ["privacy_version='x'", "name='Someone else'", "erased_at=now()", "keep_reason='legal'"]) await fails(as('A', `update enquiries set ${c} where id=$1`, [e]), /permission denied/);
  await fails(as('A', 'insert into privacy_log(enquiry_id,action,reason) values($1,$2,$3)', [e, 'erase', 'just because']), /permission denied/);
  assert.equal((await get('A', 'select given from consents_current where enquiry_id=$1', [e])).given, true); await fails(db.query('update consents set given=false where enquiry_id=$1', [e]), /cannot be changed/);
});
test('erasure needs two different shareholders, clears every personal field at once, and leaves no personal values in the history', async () => {
  const { e } = await request(); await as('A', "update enquiries set status='closed', internal_note='called Private Person' where id=$1", [e]);
  await as('A', 'select app.approve_erasure($1, $2)', [e, 'asked to be forgotten']); await fails(as('A', 'select app.erase_request($1)', [e]), /Not enough approvals: |Not enough approvals for this erasure: 1 of 2/);
  await as('A', 'select app.approve_erasure($1, $2)', [e, 'asked again']); await fails(as('B', 'select app.erase_request($1)', [e]), /1 of 2/);
  await fails(as('B', 'select app.approve_erasure($1, $2)', [e, 'mail from person@example.com']), /clean_reason|check constraint/);
  await as('B', 'select app.approve_erasure($1, $2)', [e, 'second approval']); await as('C', 'select app.erase_request($1)', [e]);
  const r = (await as<Row>('A', 'select * from enquiries where id=$1', [e]))[0]; assert.deepEqual([r.name, r.email, r.phone, r.vin, r.message, r.internal_note], ['[erased]', '[erased]', null, null, null, null]); assert.ok(r.erased_at); assert.equal(r.reference.startsWith('OMX-PRIV-'), true);
  assert.equal((await as<Row>('A', 'select name from files where enquiry_id=$1', [e]))[0].name, '[erased]');
  const hist = JSON.stringify((await db.query("select changes from audit_log where row_id=$1 or row_id in (select id from files where enquiry_id=$1)", [e])).rows); for (const s of ['Private Person', 'person@example.com', '+971500000000', 'WVWZZZ', 'person-photo']) assert.ok(!hist.includes(s), s);
  await fails(as('A', "update enquiries set status='new' where id=$1", [e]), /erased and cannot change/); await fails(as('A', 'select app.erase_request($1)', [e]), /already been erased/);
  await fails(as('X', 'select app.approve_erasure($1, $2)', [(await request()).e, 'staff try']), /not allowed/);
});
test('a held request cannot be erased, and releasing a hold takes a second shareholder', async () => {
  const { e } = await request(); const [{ h }] = await as<{ h: string }>('A', "select app.hold_request($1, 'dispute', 'warranty claim open', app.today() + 30) h", [e]);
  assert.equal((await get('A', 'select keep_reason k from enquiries where id=$1', [e])).k, 'dispute');
  await fails(as('B', 'select app.approve_erasure($1, $2)', [e, 'try']), /must be kept/);
  await as('A', 'select app.ask_release($1, $2)', [h, 'claim settled']); await fails(as('A', 'select app.release_hold($1)', [h]), /second shareholder/);
  await as('B', 'select app.release_hold($1)', [h]); assert.equal((await get('A', 'select keep_reason k from enquiries where id=$1', [e])).k, null);
  assert.deepEqual((await as<{ action: string }>('A', 'select action from privacy_log where enquiry_id=$1 order by id', [e])).map((x) => x.action), ['keep', 'release']);
  const q = await get('A', "insert into quotations(number,enquiry_id,description,landed_cost,price,valid_until) values('Q-PRIV-'||gen_random_uuid(),$1,'x',1,2,current_date+5) returning id", [e]);
  await as('A', "update quotations set status='sent' where id=$1", [q.id]); await as('A', "update quotations set status='accepted' where id=$1", [q.id]);
  const r = await one('A', 'select keep_reason k, last_contact_at from enquiries where id=$1', [e]) as unknown as Row; assert.equal(r.k, 'order'); assert.ok(r.last_contact_at);
});
test('privacy settings change only when a second shareholder confirms what they saw', async () => {
  const seen = async (k: string) => (await get('A', 'select proposed_at::text t from privacy_settings where key=$1', [k])).t;
  await fails(as('A', "select app.propose_privacy_setting('erase_approvals', 0, false, 'fewer people')"), /At least one approval|check constraint/);
  await fails(as('A', "select app.propose_privacy_setting('erase_approval_days', 14, false, 'call +971 50 123 4567')"), /Say why/);
  await as('A', "select app.propose_privacy_setting('erase_approval_days', 14, false, 'agreed at the meeting')"); await fails(as('A', "select app.confirm_privacy_setting('erase_approval_days', $1::timestamptz)", [await seen('erase_approval_days')]), /second shareholder/);
  await as('B', "select app.confirm_privacy_setting('erase_approval_days', $1::timestamptz)", [await seen('erase_approval_days')]); assert.equal((await get('A', "select value from privacy_settings where key='erase_approval_days'")).value, 14);
  await fails(as('A', "update privacy_settings set value=1 where key='erase_approvals'"), /permission denied/);
  // B opens the page showing 3, A changes the proposal to 1: B's confirmation of what they saw is refused.
  await as('A', "select app.propose_privacy_setting('erase_approvals', 3, false, 'more care')"); const shown = await seen('erase_approvals');
  await new Promise((ok) => setTimeout(ok, 5)); await as('A', "select app.propose_privacy_setting('erase_approvals', 1, false, 'quicker')");
  await fails(as('B', "select app.confirm_privacy_setting('erase_approvals', $1::timestamptz)", [shown]), /proposal changed/);
  assert.equal((await get('A', "select value from privacy_settings where key='erase_approvals'")).value, 2);
  await as('B', "select app.propose_privacy_setting('erase_approval_days', 7, false, 'back to normal')"); await as('C', "select app.confirm_privacy_setting('erase_approval_days', $1::timestamptz)", [await seen('erase_approval_days')]);
  await as('B', "select app.propose_privacy_setting('erase_approvals', 2, false, 'back to two')"); await as('C', "select app.confirm_privacy_setting('erase_approvals', $1::timestamptz)", [await seen('erase_approvals')]);
});
test('erasures done on the website are applied again to the copy, for example after a restore, and only by the server', async () => {
  const { e, id } = await request(); await fails(as('A', 'select app.apply_erasures($1)', [[id]]), /permission denied/);
  assert.equal((await db.query<{ n: number }>('select app.apply_erasures($1) n', [[id]])).rows[0].n, 1); assert.equal((await as<Row>('A', 'select name from enquiries where id=$1', [e]))[0].name, '[erased]');
  const later = await request({ erased_at: '2026-12-20T00:00:00Z', name: '[erased]', email: '[erased]', phone: null, message: null, vin: null }); assert.ok((await as<Row>('A', 'select erased_at from enquiries where id=$1', [later.e]))[0].erased_at);
});

test('signed-in users cannot erase or invent consents through the privacy import, and erasing ends holds and stops later changes', async () => {
  const { e, id } = await request(); const fake = JSON.stringify({ id, erased_at: '2026-12-20T00:00:00Z' }), consent = JSON.stringify([{ id: `${id}-forged`, purpose: 'marketing', given: 1, notice_version: 'x', source: 'form' }]);
  for (const w of ['X', 'A'] as const) await fails(as(w, 'select app.import_privacy($1, $2::jsonb, $3::jsonb)', [e, fake, consent]), /permission denied/);
  await fails(db.query('select app.import_privacy($1, $2::jsonb, $3::jsonb)', [e, JSON.stringify({ id: 'someone-else', erased_at: 'x' }), '[]']), /does not match/);
  assert.equal((await get('A', 'select erased_at from enquiries where id=$1', [e])).erased_at, null);
  await as('A', "select app.hold_request($1, 'legal', 'kept for the auditor', app.today() + 30)", [e]);
  await fails(as('A', "select app.hold_request($1, 'legal', 'too far ahead', app.today() + 400)", [e]), /12 months/);
  // An erasure on the website record wins over a dashboard hold: it was approved there, with that record's own holds released.
  await db.query('select app.apply_erasures($1)', [[id]]);
  assert.equal((await get('A', 'select count(*)::int n from holds_open where enquiry_id=$1', [e])).n, 0);
  const q = await get('A', "insert into quotations(number,enquiry_id,description,landed_cost,price,valid_until) values('Q-PRIV-'||gen_random_uuid(),$1,'x',1,2,current_date+5) returning id", [e]);
  await as('A', "update quotations set status='sent' where id=$1", [q.id]); await as('A', "update quotations set status='accepted' where id=$1", [q.id]);
  assert.equal((await get('A', 'select keep_reason k from enquiries where id=$1', [e])).k, null);
  for (const t of ['note ٠٥٠١٢٣٤٥٦٧', 'mail me at x＠y.com']) await fails(as('A', "select app.add_privacy_request('access', app.today(), null, $1)", [t]), /check constraint/);
});
test('website record steps that need two shareholders, privacy requests and incidents', async () => {
  const [{ a }] = await as<{ a: string }>('A', "select app.ask_d1('processor', 'supabase:dpa:approved', 'Supabase DPA signed 2026', 'read at the meeting') a");
  await fails(as('A', "select app.ask_d1('processor', 'supabase:dpa:approved', 'again', 'twice')"), /already waiting/);
  await fails(as('A', "select app.ask_d1('processor', 'nobody:dpa:approved', 'x doc', 'bad target')"), /check constraint/);
  await fails(as('A', 'select * from app.take_d1($1)', [a]), /second shareholder/); await fails(as('X', 'select * from app.take_d1($1)', [a]), /not allowed/);
  assert.equal((await as<Row>('B', 'select * from app.take_d1($1)', [a]))[0].target, 'supabase:dpa:approved'); await fails(as('C', 'select * from app.take_d1($1)', [a]), /not waiting/);
  const [{ r }] = await as<{ r: string }>('A', "select app.add_privacy_request('access', app.today() - 2, 'omx-2612-0001-abc', 'asked by email for a copy') r");
  const pr = await get('A', 'select reference, due_on - received_on d from privacy_requests where id=$1', [r]); assert.deepEqual([pr.reference, pr.d], ['OMX-2612-0001-ABC', 30]);
  await fails(as('X', "select app.add_privacy_request('access', app.today(), null, 'staff try')"), /not allowed/);
  await as('B', 'select app.close_privacy_request($1, $2)', [r, 'copy sent']); await fails(as('B', 'select app.close_privacy_request($1, $2)', [r, 'again']), /not open/);
  const [{ i }] = await as<{ i: string }>('A', "select app.add_incident(now() - interval '1 hour', 'export sent to the wrong supplier', 'few') i");
  await fails(as('A', 'select app.close_incident($1, $2, null)', [i, 'contained']), /notified/); await as('A', 'select app.close_incident($1, $2, false)', [i, 'contained, low risk']);
  await fails(db.query('delete from privacy_incidents where id=$1', [i]), /cannot be changed/);
});
