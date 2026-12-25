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
  const f = [{ name: 'plate.jpg', mime: 'image/jpeg', size: 10, path: 'd1-file-1' }];
  const imp = (w: Who) => as<{ id: string }>(w, 'select app.import_enquiry($1::jsonb, $2::jsonb) id', [JSON.stringify(r), JSON.stringify(f)]);
  await fails(imp('X'), /not allowed/);
  const [a] = await imp('B'); const [b] = await imp('C'); assert.equal(a.id, b.id);
  const e = await one('A', 'select reference, created_at::text t, created_by, source_no from enquiries where id=$1', [a.id]) as unknown as { reference: string; t: string; created_by: string | null; source_no: string };
  assert.equal(e.reference, r.reference); assert.match(e.t, /^2026-12-20 08:00:00/); assert.equal(e.created_by, null); assert.equal((await as('A', 'select 1 from files where enquiry_id=$1', [a.id])).length, 1);
  assert.equal((await as<{ n: string }>('A', 'select app.imported_upto()::text n'))[0].n, '7');
  await as('A', "update enquiries set reference='OMX-FAKE', source_id='x', status='in_progress' where id=$1", [a.id]); const after = await one('A', 'select reference, source_id, status from enquiries where id=$1', [a.id]) as unknown as Record<string, string>;
  assert.deepEqual([after.reference, after.source_id, after.status], [r.reference, 'd1-req-1', 'in_progress']);
  await fails(as('A', "insert into enquiries(kind,name,email,source_id,reference) values('parts','x','x@x.x','fake','OMX-1')"), /permission denied/);
});

// --- sales orders, invoices and payments (0011) ---
const yr = String(new Date().getFullYear());
const customer = async () => (await ins('A', "insert into customers(name,address) values('Buyer LLC','Ajman')")).id;
const quote = async (status: string, price = 1000) => { const c = await customer(); const q = await ins('A', `insert into quotations(number,customer_id,description,landed_cost,price,valid_until) values('Q-'||gen_random_uuid(),$1,'Pumps',100,${price},current_date+30)`, [c]); if (status !== 'draft') await as('A', `update quotations set status='${status}' where id=$1`, [q.id]); return q; };
const draft = (sub: string, rate = 5, extra = '', p: unknown[] = []) => ins('A', `insert into invoices(customer_id,division,description,subtotal,vat_rate${extra ? `,${extra}` : ''}) values((select id from customers limit 1),'automotive','Pumps',${sub},${rate}${p.length ? `,${p.map((_, i) => `$${i + 1}`).join(',')}` : ''})`, p);
const issue = async (w: Who, id: string) => { await as(w, "update invoices set status='issued' where id=$1", [id]); return one(w, 'select * from invoices where id=$1', [id]) as unknown as Promise<Row>; };
const inv = (id: string) => one('A', 'select * from invoices where id=$1', [id]) as unknown as Promise<Row>;
const pay = (w: Who, col: string, id: string, amount: string, ref = 'TT 1') => ins(w, `insert into payments(${col},amount,paid_on,method,reference) values($1,${amount},current_date,'bank_transfer',$2)`, [id, ref]);

test('a sales order is made only from an accepted quotation, once, and keeps its amount', async () => {
  const d = await quote('sent'); await fails(as('A', 'insert into sales_orders(quotation_id) values($1)', [d.id]), /accepted quotation/);
  const q = await quote('accepted', 2000); const so = await ins('A', "insert into sales_orders(quotation_id,amount,number) values($1,1,null)", [q.id]);
  assert.match(so.number, new RegExp(`^SO-${yr}-\\d{4}$`)); assert.equal(so.amount, '2000.00'); assert.equal(so.status, 'open'); assert.equal(so.customer_id, q.customer_id);
  await fails(as('A', 'insert into sales_orders(quotation_id) values($1)', [q.id]), /already has a sales order/);
  await fails(as('A', 'update sales_orders set amount=1 where id=$1', [so.id]), /keeps the customer/); await fails(as('A', "update sales_orders set status='invoiced' where id=$1", [so.id]), /follow the shipments/);
  await fails(as('A', "insert into sales_orders(quotation_id,number) values($1,'SO-1')", [(await quote('accepted')).id]), /issued by the system/);
});
test('an order cannot be cancelled once a shipment exists, and shipments move forward only', async () => {
  const free = await ins('A', 'insert into sales_orders(quotation_id) values($1)', [(await quote('accepted')).id]); await as('B', "update sales_orders set status='cancelled' where id=$1", [free.id]);
  await fails(as('A', 'insert into shipments(sales_order_id) values($1)', [free.id]), /cancelled or closed/);
  const so = await ins('A', 'insert into sales_orders(quotation_id) values($1)', [(await quote('accepted')).id]); const s1 = await ins('A', "insert into shipments(sales_order_id,carrier,tracking,status) values($1,'Road','AWB1','delivered')", [so.id]);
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
  const staff = '00000000-0000-4000-8000-0000000000ed'; await db.query("insert into auth.users values ($1,'staff2@test.local')", [staff]); await db.query("insert into members(user_id,role,display_name) values($1,'staff','Staff two')", [staff]);
  const me = uid.X; (uid as Record<string, string>).X = staff;
  try {
    for (const t of ['sales_orders', 'invoices', 'bills', 'payments', 'ageing', 'pnl_lines']) { assert.ok((await as('A', `select 1 from ${t}`)).length, `owners see ${t}`); assert.equal((await as('X', `select 1 from ${t}`)).length, 0, t); }
    assert.ok((await as('X', 'select number from shipments')).length); await fails(as('X', "insert into payments(invoice_id,amount,paid_on,method) values((select id from invoices limit 1),1,current_date,'cash')"), /row-level security|not fully paid/);
  } finally { (uid as Record<string, string>).X = me; }
});
