// Isolated staging run: the real dashboard code against a throwaway Postgres 17 (TLS, certificate checked) and wrangler's local
// D1 and R2. Only sign-in (stubs/auth.mts) and the Next request context (stubs/*.mjs) are stand-ins. Nothing remote.
//   tests/staging/setup.sh && npx tsx --import ./tests/staging/hooks.mjs tests/staging/run.mts [scenario]
// Scenarios: 1 copy gate, 2 erasure, 3 holds, 4 recovery, 5/7 restore, 6 concurrency, 8 direct calls, 9 erasure check down,
// 10 half copies with missing website records, 11 erasure during a copy, 12 two page loads at once, 13 a binding missing. Exits non-zero if any check fails.
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const H = new URL('.', import.meta.url).pathname, R = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const S = process.env.OMNEX_STAGING_DIR ?? `${process.env.TMPDIR ?? tmpdir()}/omnex-staging`.replace('//', '/');
Object.assign(process.env, { OMNEX_HOST: 'cloudflare', DATABASE_URL: 'postgres://postgres@localhost:55432/omnex', DATABASE_CA: readFileSync(`${S}/tls/ca.crt`, 'utf8'), OMNEX_COPY_REQUESTS: '1', LC_ALL: 'C' });
const only = process.argv[2] ?? '';
const { getPlatformProxy } = await import('wrangler');
let proxy = await getPlatformProxy({ configPath: `${H}wrangler.staging.jsonc`, persist: { path: `${S}/d1/v3` } });
const G = globalThis as unknown as { __stagingEnv: unknown; __member: unknown };
G.__stagingEnv = proxy.env;
const env = () => G.__stagingEnv as { DB: D1Database; FILES: R2Bucket };
type D1Database = import('@cloudflare/workers-types').D1Database; type R2Bucket = import('@cloudflare/workers-types').R2Bucket;

const app = (p: string) => import(`${R}/src/${p}`);
const { tx } = await app('lib/db.ts');
const { saveRequest } = await app('lib/requests.ts');
const { put } = await app('lib/storage.ts');
const { prepareRequests } = await app('app/(internal)/dashboard/requests-sync.ts');
const A = await app('app/(internal)/dashboard/privacy-actions.ts');
const sys = <T,>(s: string, p: unknown[] = []) => tx('system', (q: (a: string, b?: unknown[]) => Promise<T[]>) => q(s, p)) as Promise<T[]>;
const d1all = async <T,>(s: string, ...a: unknown[]) => ((await env().DB.prepare(s).bind(...a).all<T>()).results ?? []) as T[];

// Members: A, B, C shareholders and X staff, each with an auth user, as Supabase would have them.
const uid = { A: '00000000-0000-4000-8000-00000000000a', B: '00000000-0000-4000-8000-00000000000b', C: '00000000-0000-4000-8000-00000000000c', X: '00000000-0000-4000-8000-0000000000ff' };
for (const [k, u] of Object.entries(uid)) await sys('insert into auth.users values ($1, $2) on conflict do nothing', [u, `${k.toLowerCase()}@staging.test`]);
for (const k of ['A', 'B', 'C']) await sys('update members set user_id = $1 where seat = $2 and user_id is null', [uid[k as 'A'], k]);
await sys("insert into members (user_id, role, display_name) select $1, 'staff', 'Staff X' where not exists (select 1 from members where user_id = $1)", [uid.X]);
const M: Record<string, unknown> = {};
for (const k of Object.keys(uid)) M[k] = { ...(await sys<Record<string, unknown>>('select id, seat, role, display_name from members where user_id = $1', [uid[k as 'A']]))[0], user: uid[k as 'A'] };
const as = (k: string | null) => { G.__member = k ? M[k] : null; };

// Evidence
let failed = 0, passed = 0;
function check(name: string, c: string, expected: unknown, observed: unknown) {
  const e = JSON.stringify(expected), o = JSON.stringify(observed), pass = e === o; pass ? passed++ : failed++;
  console.log(`${pass ? 'PASS' : 'FAIL'} [${name}] ${c} | expected ${e} | observed ${o}`);
}
const msg = (r: { ok?: string; error?: string } | null) => (r?.ok ? 'ok' : r?.error ?? 'none');
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
let ipn = 0;
async function website(name = 'Private Person', withFile = true) {
  as('A'); const path = withFile ? await put(new TextEncoder().encode('photo bytes'), 'image/png') : null;
  const ref = await saveRequest({ kind: 'parts', name, email: 'person@example.com', phone: '+971500000000', vin: 'WVWZZZ1JZXW000001', message: 'part for my truck', locale: 'en', key: crypto.randomUUID() } as never, `staging-ip-${++ipn}`, path ? [{ name: 'my-id-card.png', mime: 'image/png', size: 11, path }] : []);
  const [r] = await d1all<{ id: string }>('select id from enquiries where reference = ?', ref);
  return { ref, d1: r.id, path };
}
// The notice version the website record was saved with, read from D1, not assumed.
const notice = async (d1: string) => (await d1all<{ v: string }>('select privacy_version v from enquiries where id = ?', d1))[0]?.v ?? 'missing';
const copyOf = async (d1: string) => (await sys<Record<string, unknown>>('select * from enquiries where source_id = $1', [d1]))[0];
const pgCount = async () => Number((await sys<{ n: string }>('select count(*) n from enquiries'))[0].n);
const r2Has = async (k: string | null) => (k ? !!(await env().FILES.head(k)) : false);
const setFlag = (on: boolean) => { process.env.OMNEX_COPY_REQUESTS = on ? '1' : '0'; };
async function approveProcessors() {
  for (const item of ['dpa', 'transfer_assessment']) {
    as('A'); await A.processorAskAction(null, fd({ processor: 'supabase', item, status: 'approved', document: `Supabase ${item} signed`, reason: 'read at the owners meeting' }));
    const [a] = await sys<{ id: string }>("select id from privacy_asks where target = $1 and done_at is null and cancelled_at is null", [`supabase:${item}:approved`]);
    as('B'); await A.d1TakeAction(a.id, null);
  }
}
const run = (n: string) => !only || only === n;
const UNFINISHED = 'The website record could not be finished just now. Nothing is lost: open the Privacy page and use Try again.';
if (only && only !== '1') await approveProcessors();

// 1. Copying stays off without the owners' approvals
if (run('1')) {
  const w = await website('Copy Test');
  setFlag(true); await prepareRequests();
  check('1 sync gate', 'flag on, no processor approvals: nothing copied', 0, await pgCount());
  as('A'); await A.processorAskAction(null, fd({ processor: 'supabase', item: 'dpa', status: 'approved', document: 'Supabase DPA signed', reason: 'read at the owners meeting' }));
  const [a1] = await sys<{ id: string }>("select id from privacy_asks where target = 'supabase:dpa:approved' and done_at is null");
  check('1 sync gate', 'one shareholder cannot confirm their own processor approval', 'A second shareholder, not the one who asked, has to do this.', msg(await A.d1TakeAction(a1.id, null)));
  as('X'); check('1 sync gate', 'staff cannot confirm a processor approval', 'Your account is not allowed to do that.', msg(await A.d1TakeAction(a1.id, null)));
  as('B'); await A.d1TakeAction(a1.id, null); await prepareRequests();
  check('1 sync gate', 'only the DPA recorded: nothing copied', 0, await pgCount());
  let refused = 'no error'; try { await env().DB.prepare("insert into processor_approvals (processor, item, status, document, approved_by, second_by) values ('supabase','transfer_assessment','approved','x','seat A','SEAT A ')").run(); } catch (e) { refused = /CHECK/.test(String(e)) ? 'CHECK refused' : String(e); }
  check('1 sync gate', 'D1 refuses one person recording both names', 'CHECK refused', refused);
  await approveProcessors(); setFlag(false); await prepareRequests();
  check('1 sync gate', 'both approvals but OMNEX_COPY_REQUESTS off: nothing copied', 0, await pgCount());
  setFlag(true); await prepareRequests(); const c = await copyOf(w.d1);
  check('1 sync gate', 'both approvals and flag on: copied with notice version', [true, await notice(w.d1)], [!!c, c?.privacy_version]);
  as('A'); await A.processorAskAction(null, fd({ processor: 'supabase', item: 'dpa', status: 'revoked', document: 'DPA withdrawn', reason: 'contract ended' }));
  const [rv] = await sys<{ id: string }>("select id from privacy_asks where target = 'supabase:dpa:revoked' and done_at is null"); as('C'); await A.d1TakeAction(rv.id, null);
  const w2 = await website('After Revoke'); await prepareRequests();
  check('1 sync gate', 'after a revocation new requests are not copied', false, !!(await copyOf(w2.d1)));
  await approveProcessors();
}

// 2. Erasure reaches D1, the stored files and the copy
if (run('2')) {
  setFlag(true); const w = await website('Erase Me'); await prepareRequests(); const c = await copyOf(w.d1); const id = String(c.id);
  as('A'); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' }));
  as('A'); check('2 erasure', 'one approval is not enough', /Not enough approvals/.test(msg(await A.eraseAction(id, null))), true);
  as('B'); await A.approveErasureAction(id, null, fd({ reason: 'second approval' }));
  as('C'); const res = msg(await A.eraseAction(id, null));
  const p = await copyOf(w.d1), [d] = await d1all<Record<string, unknown>>('select * from enquiries where id = ?', w.d1);
  check('2 erasure', 'dashboard erase result', 'ok', res);
  check('2 erasure', 'copy cleared', ['[erased]', '[erased]', null, null, null], [p.name, p.email, p.phone, p.vin, p.message]);
  check('2 erasure', 'D1 original cleared', ['[erased]', '[erased]', null, null, null, true], [d.name, d.email, d.phone, d.vin, d.message, !!d.erased_at]);
  check('2 erasure', 'stored file deleted from R2', false, await r2Has(w.path));
  check('2 erasure', 'erasure recorded in the R2 ledger', true, !!(await env().FILES.head(`erasures/${w.d1}.json`)));
  check('2 erasure', 'D1 says nothing unfinished except confirming other copies', [[0, 0, 1]], (await d1all<Record<string, number>>('select ledger_pending, files_pending, copies_pending from erasures_unfinished where id = ?', w.d1)).map((r) => [r.ledger_pending, r.files_pending, r.copies_pending]));
  const hist = JSON.stringify(await sys('select changes from audit_log where row_id = $1 or row_id in (select id from files where enquiry_id = $1)', [id]));
  check('2 erasure', 'no personal values left in the change history', [false, false, false], ['Erase Me', 'person@example.com', 'my-id-card'].map((s) => hist.includes(s)));
  const fileRoute = (await app('app/(internal)/dashboard/file/[id]/route.ts')).GET; const [f] = await sys<{ id: string }>('select id from files where enquiry_id = $1', [id]);
  as('A'); check('2 erasure', 'file link of an erased request', 404, (await fileRoute(new Request('http://x'), { params: Promise.resolve({ id: f.id }) })).status);
  // D1 only (copying off): erase by reference on the website record, then the copy follows at the next sync.
  const w2 = await website('Website Only'); setFlag(false);
  as('A'); await A.d1ApproveAction(null, fd({ reference: w2.ref, reason: 'asked to be forgotten' })); as('B'); await A.d1ApproveAction(null, fd({ reference: w2.ref.toLowerCase(), reason: 'agreed' }));
  as('C'); check('2 erasure', 'D1-only erase', 'ok', msg(await A.d1EraseAction(w2.d1, null)));
  check('2 erasure', 'D1-only: original cleared and file gone', ['[erased]', false], [(await d1all<{ name: string }>('select name from enquiries where id = ?', w2.d1))[0].name, await r2Has(w2.path)]);
}

// 3. Holds block erasure, and releasing one takes a second shareholder
if (run('3')) {
  setFlag(true); const w = await website('Held Person'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  as('A'); await A.holdAction(id, null, fd({ kind: 'dispute', note: 'warranty claim open', review_by: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) }));
  const [h] = await sys<{ id: string; source_hold_id: string }>('select id, source_hold_id from holds where enquiry_id = $1', [id]);
  check('3 holds', 'dashboard hold mirrored as a D1 legal hold', ['dispute'], (await d1all<{ kind: string }>('select kind from legal_holds where id = ? and released_at is null', Number(h.source_hold_id))).map((x) => x.kind));
  as('B'); check('3 holds', 'approving erasure of a held copy', 'This request must be kept and cannot be erased.', msg(await A.approveErasureAction(id, null, fd({ reason: 'try' }))));
  for (const k of ['B', 'C']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'try anyway' })); }
  as('A'); check('3 holds', 'erasing the held D1 original with two approvals', 'This request must be kept and cannot be erased.', msg(await A.d1EraseAction(w.d1, null)));
  check('3 holds', 'D1 original still intact', 'Held Person', (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name);
  as('A'); await A.askReleaseAction(h.id, null, fd({ reason: 'claim settled' }));
  as('A'); check('3 holds', 'the asker cannot release', 'A second shareholder, not the one who asked, has to release the hold.', msg(await A.releaseHoldAction(h.id, null)));
  as('X'); check('3 holds', 'staff cannot release', 'Your account is not allowed to do that.', msg(await A.releaseHoldAction(h.id, null)));
  as('B'); await A.releaseHoldAction(h.id, null);
  check('3 holds', 'released in both, with both names in D1', [null, 'seat B', 'seat A'], await d1all<{ k: string | null; b: string; a: string }>('select e.keep_reason k, h.released_by b, h.authorised_by a from legal_holds h join enquiries e on e.id = h.enquiry_id where h.id = ?', Number(h.source_hold_id)).then((r) => [r[0].k, r[0].b, r[0].a]));
  // D1-only hold
  const w2 = await website('Held Website Only');
  as('A'); await A.d1HoldAction(null, fd({ reference: w2.ref, kind: 'legal', note: 'kept for the auditor', review_by: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) }));
  const [h2] = await d1all<{ id: number }>('select id from legal_holds where enquiry_id = ? and released_at is null', w2.d1);
  as('A'); await A.d1AskReleaseAction(h2.id, null, fd({ reason: 'audit finished' }));
  const [ask] = await sys<{ id: string }>("select id from privacy_asks where kind = 'release_hold' and target = $1 and done_at is null", [String(h2.id)]);
  as('A'); check('3 holds', 'D1-only: the asker cannot release', 'A second shareholder, not the one who asked, has to do this.', msg(await A.d1TakeAction(ask.id, null)));
  let direct = 'no error'; try { await env().DB.prepare("update legal_holds set released_at = 'x', released_by = 'seat A', authorised_by = 'seat a', release_reason = 'self' where id = ?").bind(h2.id).run(); } catch (e) { direct = /different person/.test(String(e)) ? 'refused' : String(e); }
  check('3 holds', 'D1 refuses one person as releaser and authoriser', 'refused', direct);
  as('C'); check('3 holds', 'D1-only: a second shareholder releases', 'ok', msg(await A.d1TakeAction(ask.id, null)));
}

// 4. Interrupted erasure and copy recover without inconsistent records
if (run('4')) {
  setFlag(true); const w = await website('Interrupted'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' })); }
  const real = env().FILES, broken = new Proxy(real, { get: (t, k) => (k === 'delete' ? async () => { throw new Error('R2 unavailable'); } : (t as never)[k]) });
  G.__stagingEnv = { ...proxy.env, FILES: broken };
  as('C'); const r1 = msg(await A.eraseAction(id, null)); G.__stagingEnv = proxy.env;
  const [d] = await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1), [u] = await d1all<Record<string, number>>('select ledger_pending, files_pending from erasures_unfinished where id = ?', w.d1);
  check('4 recovery', 'R2 fails during erasure: owner is told it is unfinished, not that nothing changed', 'The website record could not be finished just now. Nothing is lost: open the Privacy page and use Try again.', r1);
  check('4 recovery', 'state after the failure: D1 erased, ledger written, files pending', ['[erased]', 0, 1, true], [d.name, u?.ledger_pending, u?.files_pending, await r2Has(w.path)]);
  await prepareRequests();
  check('4 recovery', 'next page load erases the copy from D1 and the ledger', '[erased]', (await copyOf(w.d1)).name);
  as('C'); check('4 recovery', 'retry finishes', 'ok', msg(await A.d1EraseAction(w.d1, null)));
  check('4 recovery', 'after retry: file gone, nothing pending but copies', [false, [[0, 0]]], [await r2Has(w.path), (await d1all<Record<string, number>>('select ledger_pending, files_pending from erasures_unfinished where id = ?', w.d1)).map((r) => [r.ledger_pending, r.files_pending])]);
  // The copy is interrupted after the request is copied but before its privacy details are.
  const w2 = await website('Copy Interrupted');
  const db = await app('lib/db.ts'); const realTx = db.tx; let once = true;
  const g = globalThis as unknown as { __omx?: Promise<{ tx: (...a: unknown[]) => Promise<unknown> }> }; const drv = await g.__omx!; const orig = drv.tx;
  drv.tx = async (actor: unknown, fn: unknown) => { if (actor === 'system' && once && String(fn).includes('import_privacy')) { once = false; throw new Error('connection lost'); } return orig.call(drv, actor, fn); };
  const ok1 = await prepareRequests(); drv.tx = orig; void realTx;
  const half = await copyOf(w2.d1);
  check('4 recovery', 'interrupted copy: the layout is told the copy failed, request data still shown', 'copy_failed', ok1);
  await prepareRequests(); const fixed = await copyOf(w2.d1);
  check('4 recovery', 'half-copied request: missing details first, completed at the next load', [null, await notice(w2.d1), true], [half?.privacy_version ?? null, fixed?.privacy_version ?? null, !!fixed?.privacy_imported_at]);
  void half;
}

// 4b. A coded network failure (ECONNRESET) writing the R2 ledger after D1 has erased: told it is unfinished, and a retry finishes
if (run('4')) {
  setFlag(true); const w = await website('Ledger Reset'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' })); }
  const real = env().FILES; G.__stagingEnv = { ...proxy.env, FILES: new Proxy(real, { get: (t, k) => (k === 'put' ? async () => { throw Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' }); } : (t as never)[k]) }) };
  as('C'); const r1 = msg(await A.eraseAction(id, null)); G.__stagingEnv = proxy.env;
  const [u] = await d1all<Record<string, number>>('select ledger_pending, files_pending from erasures_unfinished where id = ?', w.d1);
  check('4 recovery', 'ECONNRESET after D1 erased: told it is unfinished', 'The website record could not be finished just now. Nothing is lost: open the Privacy page and use Try again.', r1);
  check('4 recovery', 'state after it: D1 erased, ledger not written', ['[erased]', 1], [(await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name, u?.ledger_pending]);
  as('C'); check('4 recovery', 'retry from the Privacy page finishes', 'ok', msg(await A.d1EraseAction(w.d1, null)));
  check('4 recovery', 'after retry: ledger written, file gone', [[0, 0], false], [(await d1all<Record<string, number>>('select ledger_pending, files_pending from erasures_unfinished where id = ?', w.d1)).map((r) => [r.ledger_pending, r.files_pending])[0], await r2Has(w.path)]);
  await prepareRequests(); check('4 recovery', 'the copy follows at the next load', '[erased]', (await copyOf(w.d1)).name);
}

// 4c. A D1 failure after the website record is erased (reading its files, writing the log): unfinished, and a retry finishes
if (run('4')) {
  setFlag(true);
  for (const [label, rx, via] of [['reading the files', /select path from files where enquiry_id/, 'dashboard'], ['writing the ledger log entry', /insert into privacy_log/, 'website']] as const) {
    const w = await website(`D1 Fails ${via}`); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
    if (via === 'dashboard') for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' })); }
    else for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'asked to be forgotten' })); }
    let armed = true; const real = proxy.env.DB as unknown as { prepare: (q: string) => unknown };
    G.__stagingEnv = { ...proxy.env, DB: new Proxy(real as object, { get: (t, k) => k !== 'prepare' ? (t as never)[k] : (q: string) => {
      // Approvals are already in, so the first log entry now is the erasure's 'ledger recorded'.
      if (armed && rx.test(q)) { armed = false; throw new Error('D1_ERROR: Network connection lost.: SQLITE_ERROR'); }
      return real.prepare(q); } }) };
    as('C'); const r1 = msg(via === 'dashboard' ? await A.eraseAction(id, null) : await A.d1EraseAction(w.d1, null)); G.__stagingEnv = proxy.env;
    const [d] = await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1);
    check('4 recovery', `D1 fails ${label} after erasing (${via} button): told it is unfinished`, [false, '[erased]', UNFINISHED], [armed, d.name, r1]);
    as('C'); check('4 recovery', `D1 fails ${label}: Try again on the Privacy page finishes`, 'ok', msg(await A.d1EraseAction(w.d1, null)));
    check('4 recovery', `D1 fails ${label}: nothing pending, file gone`, [0, false], [(await d1all<{ n: number }>('select count(*) n from erasures_unfinished where id = ? and (ledger_pending + files_pending) > 0', w.d1))[0].n, await r2Has(w.path)]);
  }
}

// 4e. D1 goes down right after erasing the website record and stays down, read-back included: reported as not confirmed
if (run('4')) {
  setFlag(true); const w = await website('D1 Stays Down');
  for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'asked to be forgotten' })); }
  let down = false; const real = proxy.env.DB as unknown as { prepare: (q: string) => { run: () => Promise<unknown> } & Record<string, unknown> };
  G.__stagingEnv = { ...proxy.env, DB: new Proxy(real as object, { get: (t, k) => k !== 'prepare' ? (t as never)[k] : (q: string) => {
    if (down) throw new Error('D1_ERROR: Network connection lost.: SQLITE_ERROR');
    const st = real.prepare(q); if (!/set name = '\[erased\]'/.test(q)) return st;
    return new Proxy(st as object, { get: (t2, k2) => k2 !== 'bind' ? (t2 as never)[k2] : (...a: unknown[]) => { const b = (st as never as { bind: (...x: unknown[]) => { run: () => Promise<unknown> } }).bind(...a); return { ...b, run: async () => { const out = await b.run(); down = true; return out; } }; } });
  } }) };
  as('C'); const r1 = msg(await A.d1EraseAction(w.d1, null)); G.__stagingEnv = proxy.env;
  check('4 recovery', 'D1 down after erasing, read-back too: told it could not be confirmed', [true, '[erased]', 'The website record did not answer, so this erasure could not be confirmed. Nothing is lost: open the Privacy page in a minute and use Try again if the request is listed there.'], [down, (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name, r1]);
  as('C'); check('4 recovery', 'D1 back: Try again finishes', ['ok', 0], [msg(await A.d1EraseAction(w.d1, null)), (await d1all<{ n: number }>('select count(*) n from erasures_unfinished where id = ? and (ledger_pending + files_pending) > 0', w.d1))[0].n]);
}

// 4d. The database commits the erasure but the answer is lost (ECONNRESET after COMMIT): the action reads what happened
if (run('4')) {
  setFlag(true); const g = globalThis as unknown as { __omx?: Promise<{ tx: (...a: unknown[]) => Promise<unknown> }> }; const drv = await g.__omx!; const orig = drv.tx;
  let armed = false; drv.tx = async (actor: unknown, fn: unknown) => { const out = await orig.call(drv, actor, fn); if (armed && typeof actor === 'object') { armed = false; throw Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }); } return out; };
  // A request only the dashboard has, with one stored file
  const path = await put(new TextEncoder().encode('only here'), 'image/png');
  const [{ id }] = await sys<{ id: string }>("insert into enquiries (kind, name, email) values ('parts', 'Dashboard Only', 'only@example.com') returning id");
  await sys("insert into files (name, mime, size, path, folder, enquiry_id) values ('only.png', 'image/png', 9, $1, 'enquiry', $2)", [path, id]);
  for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' })); }
  as('C'); armed = true; const r1 = msg(await A.eraseAction(id, null));
  const [p] = await sys<{ name: string }>('select name from enquiries where id = $1', [id]);
  check('4 recovery', 'dashboard-only: committed but the answer lost: reported erased, as it is', ['ok', '[erased]', false, true], [r1, p.name, await r2Has(path), !!(await env().FILES.head(`erasures/${id}.json`))]);
  // A copied request: the website record is erased in full, then the dashboard's commit answer is lost
  const w = await website('Answer Lost'); await prepareRequests(); const cid = String((await copyOf(w.d1)).id);
  for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(cid, null, fd({ reason: 'asked to be forgotten' })); }
  as('C'); armed = true; const r2 = msg(await A.eraseAction(cid, null)); drv.tx = orig;
  check('4 recovery', 'copied: committed but the answer lost: reported erased, as it is', ['ok', '[erased]', '[erased]'], [r2, (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name, (await copyOf(w.d1)).name]);
}

// 6. Concurrent requests cannot get round the rules
if (run('6')) {
  setFlag(true); const w = await website('Concurrent'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  const loads = await Promise.all(Array.from({ length: 6 }, () => prepareRequests()));
  check('6 concurrency', 'six page loads copying at once: one copy each, no errors', [true, 1], [loads.every((l) => l === 'ok'), Number((await sys<{ n: string }>('select count(*) n from enquiries where source_id = $1', [w.d1]))[0].n)]);
  // One approval, then a hold and an erase at the same moment: the erase must not win without two approvals or over the hold.
  as('A'); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' }));
  const [m1, m2] = await Promise.all([(as('B'), A.eraseAction(id, null)), A.eraseAction(id, null)]);
  check('6 concurrency', 'two erases at once with one approval', [false, false], [m1?.ok === undefined ? false : true, m2?.ok === undefined ? false : true]);
  as('B'); await A.approveErasureAction(id, null, fd({ reason: 'second approval' }));
  const review = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const both = await Promise.allSettled([(async () => { as('C'); return A.eraseAction(id, null); })(), (async () => { as('C'); return A.holdAction(id, null, fd({ kind: 'legal', note: 'auditor asked', review_by: review })); })()]);
  const pg = await copyOf(w.d1), [d] = await d1all<{ name: string; keep_reason: string | null; erased_at: string | null }>('select name, keep_reason, erased_at from enquiries where id = ?', w.d1);
  const openHolds = Number((await sys<{ n: string }>('select count(*) n from holds where enquiry_id = $1 and released_at is null', [id]))[0].n), d1Holds = (await d1all('select id from legal_holds where enquiry_id = ? and released_at is null', w.d1)).length;
  const consistent = (pg.erased_at ? 1 : 0) === (d.erased_at ? 1 : 0) && (!pg.erased_at || (openHolds === 0 && d1Holds === 0)) && (!!pg.erased_at || openHolds === d1Holds);
  check('6 concurrency', 'hold and erase at once: copy and D1 agree, no open hold on an erased request', true, consistent);
  console.log('     detail:', JSON.stringify({ results: both.map((b) => (b.status === 'fulfilled' ? msg(b.value as never) : String(b.reason))), pgErased: !!pg.erased_at, d1Erased: !!d.erased_at, openHolds, d1Holds }));
  // Two shareholders confirm one setting at once: applied once.
  as('A'); await A.proposeSettingAction('erase_approval_days', null, fd({ value: '10', reason: 'agreed at the meeting' }));
  const [s] = await sys<{ t: string }>("select proposed_at::text t from privacy_settings where key = 'erase_approval_days'");
  const conf = await Promise.all([(as('B'), A.confirmSettingAction('erase_approval_days', s.t, null)), (async () => { as('C'); return A.confirmSettingAction('erase_approval_days', s.t, null); })()]);
  check('6 concurrency', 'two confirmations at once: exactly one applies', 1, conf.filter((c) => c?.ok).length);
  check('6 concurrency', 'D1 and copy agree on the setting', [10, 10], [(await sys<{ value: number }>("select value from privacy_settings where key = 'erase_approval_days'"))[0].value, (await d1all<{ value: number }>("select value from privacy_settings where key = 'erase_approval_days'"))[0].value]);
  as('B'); await A.proposeSettingAction('erase_approval_days', null, fd({ value: '7', reason: 'back to normal' }));
  const [s2] = await sys<{ t: string }>("select proposed_at::text t from privacy_settings where key = 'erase_approval_days'"); as('A'); await A.confirmSettingAction('erase_approval_days', s2.t, null);
}

// 8. Calling the server actions or the database directly does not skip an approval
if (run('8')) {
  setFlag(true); const w = await website('Direct Calls'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  as('X'); check('8 direct', 'staff calls the erase action', 'Your account is not allowed to do that.', msg(await A.eraseAction(id, null)));
  as('X'); check('8 direct', 'staff calls the D1 erase action', 'Your account is not allowed to do that.', msg(await A.d1EraseAction(w.d1, null)));
  as(null); let out = ''; try { await A.d1EraseAction(w.d1, null); } catch (e) { out = String((e as { digest?: string }).digest); } check('8 direct', 'signed out calls the D1 erase action', 'NEXT_REDIRECT', out);
  { // staff against a fully erased and an unfinished website record: refused, and told nothing about either
    const done = await website('Staff Done'), half = await website('Staff Half');
    for (const x of [done, half]) for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: x.ref, reason: 'asked to be forgotten' })); }
    as('C'); await A.d1EraseAction(done.d1, null);
    const real = env().FILES; G.__stagingEnv = { ...proxy.env, FILES: new Proxy(real, { get: (t, k) => (k === 'delete' ? async () => { throw new Error('R2 unavailable'); } : (t as never)[k]) }) };
    as('C'); await A.d1EraseAction(half.d1, null); G.__stagingEnv = proxy.env;
    check('8 direct', 'set up: one erasure complete, one unfinished', [0, 1], [(await d1all<{ n: number }>('select count(*) n from erasures_unfinished where id = ? and files_pending > 0', done.d1))[0].n, (await d1all<{ n: number }>('select count(*) n from erasures_unfinished where id = ? and files_pending > 0', half.d1))[0].n]);
    for (const [label, x] of [['complete', done], ['unfinished', half]] as const) { as('X'); check('8 direct', `staff calls the D1 erase on a ${label} erasure`, 'Your account is not allowed to do that.', msg(await A.d1EraseAction(x.d1, null))); }
    as('C'); await A.d1EraseAction(half.d1, null);
  }
  as('A'); check('8 direct', 'a shareholder calls the D1 erase with no approvals', true, /approvals/i.test(msg(await A.d1EraseAction(w.d1, null))));
  as('A'); check('8 direct', 'a shareholder calls the copy erase with no approvals', true, /Not enough approvals/.test(msg(await A.eraseAction(id, null))));
  as('A'); check('8 direct', 'confirm a setting with a made-up time', true, /Nothing is waiting|proposal changed/.test(msg(await A.confirmSettingAction('erase_approvals', '2026-01-01T00:00:00Z', null))));
  as('A'); check('8 direct', 'unknown setting key', 'Unknown record.', msg(await A.confirmSettingAction('anything', '', null)));
  as('A'); check('8 direct', 'processor approval for a made-up provider', true, /not valid/.test(msg(await A.processorAskAction(null, fd({ processor: 'evil', item: 'dpa', status: 'approved', document: 'x doc', reason: 'bad target' })))));
  as('A'); check('8 direct', 'reason with an email address', true, /Say why|not valid/.test(msg(await A.approveErasureAction(id, null, fd({ reason: 'from person@example.com' })))));
  const direct = async (who: string, sql: string, p: unknown[] = []) => { try { await tx({ user: uid[who as 'A'] }, (q: (a: string, b?: unknown[]) => Promise<unknown>) => q(sql, p)); return 'allowed'; } catch (e) { return /permission denied|not allowed/.test(String(e)) ? 'denied' : String(e).slice(0, 80); } };
  check('8 direct', 'database: shareholder writes the privacy log directly', 'denied', await direct('A', "insert into privacy_log (enquiry_id, action, reason) values ($1, 'erase', 'forged')", [id]));
  check('8 direct', 'database: shareholder blanks a request directly', 'denied', await direct('A', "update enquiries set name = '[erased]' where id = $1", [id]));
  check('8 direct', 'database: shareholder calls blank_request', 'denied', await direct('A', "select app.blank_request($1, 'x', null)", [id]));
  check('8 direct', 'database: shareholder calls apply_erasures', 'denied', await direct('A', 'select app.apply_erasures($1)', [[w.d1]]));
  check('8 direct', 'database: shareholder calls import_privacy with erased_at', 'denied', await direct('A', 'select app.import_privacy($1, $2::jsonb, $3::jsonb)', [id, JSON.stringify({ id: w.d1, erased_at: 'x' }), '[]']));
  check('8 direct', 'database: shareholder releases a hold directly', 'denied', await direct('A', 'update holds set released_at = now()'));
  check('8 direct', 'database: staff reads the privacy log', 0, await tx({ user: uid.X }, (q: (a: string) => Promise<unknown[]>) => q('select * from privacy_log')).then((r: unknown[]) => r.length));
  check('8 direct', 'database: anon reads requests', 'denied', await (async () => { try { await tx('anon', (q: (a: string) => Promise<unknown>) => q('select name from enquiries')); return 'allowed'; } catch { return 'denied'; } })());
  check('8 direct', 'copy still intact after all attempts', 'Direct Calls', (await copyOf(w.d1)).name);
}

// 9. The erasure check cannot run (D1 unreachable): every reader shows nothing, the file route answers 503
if (run('9')) {
  setFlag(true); const w = await website('Check Down'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  const [f] = await sys<{ id: string }>('select id from files where enquiry_id = $1', [id]);
  G.__stagingEnv = { ...proxy.env, DB: new Proxy(proxy.env.DB as object, { get: (t, k) => (k === 'prepare' || k === 'batch' ? () => { throw new Error('D1 unreachable'); } : (t as never)[k]) }) };
  const pages: [string, () => Promise<unknown>][] = [
    ['overview', async () => (await app('app/(internal)/dashboard/page.tsx')).default()],
    ['requests list', async () => (await app('app/(internal)/dashboard/[resource]/page.tsx')).default({ params: Promise.resolve({ resource: 'enquiries' }), searchParams: Promise.resolve({}) })],
    ['request record', async () => (await app('app/(internal)/dashboard/[resource]/[id]/page.tsx')).default({ params: Promise.resolve({ resource: 'enquiries', id }), searchParams: Promise.resolve({}) })],
    ['privacy page', async () => (await app('app/(internal)/dashboard/privacy/page.tsx')).default()],
    ['report', async () => (await app('app/(internal)/dashboard/report/page.tsx')).default()],
    ['activity history', async () => (await app('app/(internal)/dashboard/activity/page.tsx')).default({ searchParams: Promise.resolve({}) })],
    ['documents', async () => (await app('app/(internal)/dashboard/documents/page.tsx')).default()],
    ['quotation print', async () => (await app('app/(internal)/dashboard/[resource]/[id]/print/page.tsx')).default({ params: Promise.resolve({ resource: 'quotations', id: '00000000-0000-4000-8000-000000000001' }) })],
    ['new quotation form (lists requests)', async () => (await app('app/(internal)/dashboard/[resource]/[id]/page.tsx')).default({ params: Promise.resolve({ resource: 'quotations', id: 'new' }), searchParams: Promise.resolve({}) })],
  ];
  for (const [name, read] of pages) { as('A'); let out = 'rendered'; try { await read(); } catch (e) { out = /could not be checked/.test(String((e as Error).message)) ? 'refused' : `other: ${String(e).slice(0, 60)}`; } check('9 check down', `${name}: not shown while erasures cannot be checked`, 'refused', out); }
  as('A'); check('9 check down', 'file download while erasures cannot be checked', 503, (await (await app('app/(internal)/dashboard/file/[id]/route.ts')).GET(new Request('http://x'), { params: Promise.resolve({ id: f.id }) })).status);
  G.__stagingEnv = proxy.env;
  for (const [name, read] of pages.filter(([n]) => n === 'report' || n.startsWith('new quotation'))) { as('A'); let back = 'rendered'; try { const out = JSON.stringify(await read(), (_k, x) => (typeof x === 'function' || typeof x === 'symbol' ? undefined : x)); if (name.startsWith('new') && !out.includes(w.ref)) back = 'request not listed'; } catch (e) { back = String(e).slice(0, 60); }
    check('9 check down', `${name}: comes back once D1 answers again`, 'rendered', back); }
}

// 10. Half copies whose website record is gone do not hold up later ones: more than a page load's worth of them
if (run('10')) {
  setFlag(true);
  const w = await website('Later Half Copy'); await prepareRequests();
  await sys("insert into enquiries (kind, name, email, source_id, source_no) select 'parts', 'Gone', 'gone@example.com', 'gone-' || i, -10000 + i from generate_series(1, 2100) i");
  await sys('update enquiries set privacy_imported_at = null, privacy_version = null where source_id = $1', [w.d1]);
  check('10 missing records', 'set up: 2,100 copies with no website record, then one half copy', [2101, null], [Number((await sys<{ n: string }>('select count(*) n from enquiries where source_id is not null and privacy_imported_at is null'))[0].n), (await copyOf(w.d1)).privacy_version]);
  const marked = async () => Number((await sys<{ n: string }>("select count(*) n from enquiries where source_id like 'gone-%' and privacy_missing_at is not null"))[0].n);
  await prepareRequests(); const first = await marked();
  check('10 missing records', 'first load marks 2,000 (its 40 batches) and the rest wait', 2000, first);
  await prepareRequests(); const c = await copyOf(w.d1);
  check('10 missing records', 'second load marks the rest and finishes the later half copy', [2100, await notice(w.d1), true], [await marked(), c.privacy_version, !!c.privacy_imported_at]);
  const t0 = Date.now(); await prepareRequests(); check('10 missing records', 'a third load does not look for them again (under 3 s)', true, Date.now() - t0 < 3000);
  await sys("delete from audit_log where row_id in (select id from enquiries where source_id like 'gone-%')").catch(() => {});
}

// 11. An erasure finishes on the website while a page load is copying that very request: the copy must not show it
if (run('11')) {
  setFlag(true); const w = await website('Race Person'); setFlag(false); await prepareRequests(); setFlag(true);
  for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'asked to be forgotten' })); }
  let raced = false; const real = proxy.env.DB as unknown as { prepare: (q: string) => { bind: (...a: unknown[]) => { all: () => Promise<unknown> } } };
  G.__stagingEnv = { ...proxy.env, DB: new Proxy(real as object, { get: (t, k) => k !== 'prepare' ? (t as never)[k] : (q: string) => {
    const st = real.prepare(q); if (raced || !/where no > \?/.test(q)) return st;
    return new Proxy(st as object, { get: (t2, k2) => k2 !== 'bind' ? (t2 as never)[k2] : (...a: unknown[]) => { const b = (st as never as { bind: (...x: unknown[]) => { all: () => Promise<unknown> } }).bind(...a); return { ...b, all: async () => { const res = await b.all(); raced = true; const who = G.__member; as('C'); const m = msg(await A.d1EraseAction(w.d1, null)); G.__member = who; console.log('     detail: erased on the website mid-copy:', m); return res; } }; } });
  } }) };
  as('A'); const state = await prepareRequests(); G.__stagingEnv = proxy.env;
  const c = await copyOf(w.d1);
  check('11 race', 'the erasure really happened between the copy reading D1 and the page', [true, '[erased]'], [raced, (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name]);
  check('11 race', 'when the page reads, the copy is already erased', [state, '[erased]', '[erased]'], ['ok', c?.name, c?.email]);
}

// 12. Two page loads at once: one copies a request from an older read of D1, the other applies its erasure and reads.
// A: the copier is paused after reading D1, before inserting. B: paused after inserting, before committing.
if (run('12')) {
  const realDB = proxy.env.DB as unknown as { prepare: (q: string) => unknown };
  const later = () => { let go!: () => void; const p = new Promise<void>((r) => { go = r; }); return { p, go }; };
  for (const when of ['A', 'B'] as const) {
    setFlag(true); const w = await website(`Two Loads ${when}`);
    for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'asked to be forgotten' })); }
    const paused = later(), release = later(), atFinal = later(), finalGo = later(); let armedRead = when === 'A', armedCommit = when === 'B', armedFinal = false;
    G.__stagingEnv = { ...proxy.env, DB: new Proxy(realDB as object, { get: (t, k) => k !== 'prepare' ? (t as never)[k] : (q: string) => {
      const st = realDB.prepare(q) as { bind: (...a: unknown[]) => { all: () => Promise<unknown> } };
      if (armedFinal && /where erased_at is not null/.test(q)) { armedFinal = false; return { ...st, all: async () => { atFinal.go(); await finalGo.p; return (st as never as { all: () => Promise<unknown> }).all(); } }; }
      if (!armedRead || !/where no > \?/.test(q)) return st;
      return { ...st, bind: (...a: unknown[]) => { const b = st.bind(...a); return { ...b, all: async () => { const res = await b.all(); armedRead = false; paused.go(); await release.p; return res; } }; } };
    } }) };
    const g = globalThis as unknown as { __omx?: Promise<{ tx: (...a: unknown[]) => Promise<unknown> }> }; const drv = await g.__omx!; const orig = drv.tx;
    drv.tx = async (actor: unknown, fn: unknown) => typeof actor !== 'object' || !armedCommit ? orig.call(drv, actor, fn)
      : orig.call(drv, actor, async (q: unknown) => { const out = await (fn as (q: unknown) => Promise<unknown>)(q); if (armedCommit && JSON.stringify(out ?? null).includes(w.d1)) { armedCommit = false; paused.go(); await release.p; } return out; });
    as('A'); const first = prepareRequests(); await paused.p; // the copier holds a stale read (A) or an uncommitted copy (B)
    as('C'); const erased = msg(await A.d1EraseAction(w.d1, null)); setFlag(false);
    // The second load applies erasures now; its page reads only after the first load has committed its copy and before the first
    // load's own final check (paused there), which is when a stale copy would be on show.
    const second = prepareRequests();
    setTimeout(() => { armedFinal = true; release.go(); }, 400);
    await atFinal.p; await second; const seen = (await copyOf(w.d1)) ?? null; finalGo.go(); await first; drv.tx = orig; G.__stagingEnv = proxy.env;
    check('12 two loads', `${when}: the erasure finished on the website while the copier was paused`, 'ok', erased);
    check('12 two loads', `${when}: the second load reads the committed copy, erased`, ['[erased]', '[erased]'], [seen?.name ?? 'no copy', seen?.email ?? 'no copy']);
    const after = await copyOf(w.d1); check('12 two loads', `${when}: the copy, once both are done`, ['[erased]', '[erased]'], [after?.name, after?.email]);
    const hist = JSON.stringify(await sys('select changes from audit_log where row_id = $1', [after?.id]));
    check('12 two loads', `${when}: no erased details in the copy's history`, false, hist.includes(`Two Loads ${when}`) || hist.includes('person@example.com'));
  }
}

// 13. Restored data with a binding missing: erasures cannot be checked, so the pages show nothing; with both, the erasure holds
if (run('13')) {
  setFlag(true); const w = await website('Binding Missing'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  for (const k of ['A', 'B']) { as(k); await A.d1ApproveAction(null, fd({ reference: w.ref, reason: 'asked to be forgotten' })); }
  as('C'); await A.d1EraseAction(w.d1, null); await prepareRequests();
  const restorePg = () => sys("update enquiries set name = 'Binding Missing', email = 'person@example.com', erased_at = null where id = $1", [id]); // the copy as an older backup has it
  const report = async () => { as('A'); try { const seenObj = new WeakSet(); const out = JSON.stringify(await (await app('app/(internal)/dashboard/[resource]/page.tsx')).default({ params: Promise.resolve({ resource: 'enquiries' }), searchParams: Promise.resolve({}) }), (_k, x) => { if (typeof x === 'function' || typeof x === 'symbol') return undefined; if (x && typeof x === 'object') { if (seenObj.has(x)) return undefined; seenObj.add(x); } return x; }); return out.includes('Binding Missing') ? 'shows erased details' : 'rendered'; } catch (e) { return /could not be checked/.test(String((e as Error).message)) ? 'refused' : String(e).slice(0, 60); } };
  for (const missing of ['DB', 'FILES'] as const) {
    await restorePg(); const { [missing]: _gone, ...rest } = proxy.env as Record<string, unknown>; void _gone; G.__stagingEnv = rest;
    check('13 binding missing', `restored copy, ${missing} binding missing: requests list not shown`, 'refused', await report());
    G.__stagingEnv = proxy.env;
  }
  check('13 binding missing', 'both bindings back: the erasure is applied again and the list shows no erased details', ['rendered', '[erased]'], [await report(), (await copyOf(w.d1)).name]);
}

// 5 and 7. Restores: D1 restored from before an erasure, then Postgres restored from before it. Each reader is called alone.
if (run('5') || run('7')) {
  setFlag(true); const w = await website('Restore Person'); await prepareRequests(); const id = String((await copyOf(w.d1)).id);
  const [qt] = await tx({ user: uid.A }, (q: (a: string, b?: unknown[]) => Promise<{ id: string }[]>) => q("insert into quotations (number, enquiry_id, description, landed_cost, price, valid_until) values ('Q-STAGING-1', $1, 'Brake pads', 1, 2, current_date + 5) returning id", [id]));
  await proxy.dispose(); rmSync(`${S}/snap-d1`, { recursive: true, force: true }); cpSync(`${S}/d1`, `${S}/snap-d1`, { recursive: true });
  execSync(`pg_dump -h ${S} -p 55432 -U postgres -Fc omnex -f ${S}/snap.pgdump`, { env: { ...process.env, LC_ALL: 'C' } });
  proxy = await getPlatformProxy({ configPath: `${H}wrangler.staging.jsonc`, persist: { path: `${S}/d1/v3` } }); G.__stagingEnv = proxy.env;
  for (const k of ['A', 'B']) { as(k); await A.approveErasureAction(id, null, fd({ reason: 'asked to be forgotten' })); }
  as('C'); check('5 restore', 'erased before the restores', 'ok', msg(await A.eraseAction(id, null)));
  const { getPlatformProxy: gp } = await import('wrangler'); void gp;
  const g = globalThis as unknown as { __omx?: unknown };
  async function restore(which: 'd1' | 'pg' | 'both') {
    if (which !== 'pg') { await proxy.dispose(); const ledger = `${S}/d1/v3/r2`; rmSync(`${S}/keep-r2`, { recursive: true, force: true }); cpSync(ledger, `${S}/keep-r2`, { recursive: true }); rmSync(`${S}/d1`, { recursive: true }); cpSync(`${S}/snap-d1`, `${S}/d1`, { recursive: true }); rmSync(ledger, { recursive: true }); cpSync(`${S}/keep-r2`, ledger, { recursive: true }); proxy = await getPlatformProxy({ configPath: `${H}wrangler.staging.jsonc`, persist: { path: `${S}/d1/v3` } }); G.__stagingEnv = proxy.env; }
    if (which !== 'd1') { g.__omx = undefined; execSync(`psql -h ${S} -p 55432 -U postgres -d postgres -qc "select pg_terminate_backend(pid) from pg_stat_activity where datname='omnex'" -c "drop database omnex" -c "create database omnex" && pg_restore -h ${S} -p 55432 -U postgres -d omnex ${S}/snap.pgdump`, { env: { ...process.env, LC_ALL: 'C' }, stdio: 'pipe' }); }
  }
  // The R2 bucket (and its ledger) is not restored with D1: it is a separate store, as on Cloudflare.
  await restore('both');
  check('7 backup', 'after restoring both: personal details are back in D1 and the copy (the problem being tested)', ['Restore Person', 'Restore Person'], [(await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name, (await copyOf(w.d1)).name]);
  const readers: [string, () => Promise<unknown>][] = [
    ['overview', async () => (await app('app/(internal)/dashboard/page.tsx')).default()],
    ['requests list', async () => (await app('app/(internal)/dashboard/[resource]/page.tsx')).default({ params: Promise.resolve({ resource: 'enquiries' }), searchParams: Promise.resolve({}) })],
    ['request record', async () => (await app('app/(internal)/dashboard/[resource]/[id]/page.tsx')).default({ params: Promise.resolve({ resource: 'enquiries', id }), searchParams: Promise.resolve({}) })],
    ['privacy page', async () => (await app('app/(internal)/dashboard/privacy/page.tsx')).default()],
    ['report', async () => (await app('app/(internal)/dashboard/report/page.tsx')).default()],
    ['activity history', async () => (await app('app/(internal)/dashboard/activity/page.tsx')).default({ searchParams: Promise.resolve({}) })],
    ['documents', async () => (await app('app/(internal)/dashboard/documents/page.tsx')).default()],
    ['quotation print', async () => (await app('app/(internal)/dashboard/[resource]/[id]/print/page.tsx')).default({ params: Promise.resolve({ resource: 'quotations', id: qt.id }) })],
    ['new quotation form', async () => (await app('app/(internal)/dashboard/[resource]/[id]/page.tsx')).default({ params: Promise.resolve({ resource: 'quotations', id: 'new' }), searchParams: Promise.resolve({}) })],
    ['file download', async () => { const [f] = await sys<{ id: string }>('select id from files where enquiry_id = $1', [id]); const r = await (await app('app/(internal)/dashboard/file/[id]/route.ts')).GET(new Request('http://x'), { params: Promise.resolve({ id: f.id }) }); return `status ${r.status}`; }],
  ];
  const seen = (v: unknown) => { try { return JSON.stringify(v, (_k, x) => (typeof x === 'function' || typeof x === 'symbol' ? undefined : x)); } catch (e) { return String(e); } };
  for (const [name, read] of readers) {
    await restore('both'); as('A'); let out = ''; try { out = seen(await read()); } catch (e) { out = `threw ${String((e as { digest?: string }).digest ?? e).slice(0, 60)}`; }
    const d1n = (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name, pgn = (await copyOf(w.d1)).name;
    check('5 restore', `${name}: called first after restoring D1 and Postgres`, [false, '[erased]', '[erased]'], [/Restore Person|person@example\.com|my-id-card/.test(out), d1n, pgn]);
  }
  // D1 restored alone, then Postgres alone
  await restore('both'); await prepareRequests(); await restore('d1'); as('A'); await (await app('app/(internal)/dashboard/privacy/page.tsx')).default();
  check('7 backup', 'D1 restored alone: erased again before the page reads', '[erased]', (await d1all<{ name: string }>('select name from enquiries where id = ?', w.d1))[0].name);
  await restore('pg'); as('A'); await (await app('app/(internal)/dashboard/privacy/page.tsx')).default();
  check('7 backup', 'Postgres restored alone: copy erased again before the page reads', '[erased]', (await copyOf(w.d1)).name);
}

await proxy.dispose();
console.log(`\n${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
