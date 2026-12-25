import 'server-only';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bindings } from './cloudflare';

export type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
/** Who a statement runs as. 'system' bypasses row-level security and is used only to store public enquiries. */
export type Actor = { user: string } | 'anon' | 'system';
type Driver = { tx<T>(actor: Actor, fn: (q: Q) => Promise<T>): Promise<T> };

/** The seat picker needs no password, so it can never switch on where the site is hosted. */
export const isLocal = process.env.OMNEX_LOCAL === '1' && !process.env.DATABASE_URL && !process.env.VERCEL && !process.env.OMNEX_HOST;
export const LOCAL_USERS = { A: '00000000-0000-4000-8000-00000000000a', B: '00000000-0000-4000-8000-00000000000b', C: '00000000-0000-4000-8000-00000000000c' } as const;

async function enter(q: Q, a: Actor) {
  if (a === 'system') return;
  await q("select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)", [a === 'anon' ? '' : a.user, a === 'anon' ? '{}' : JSON.stringify({ sub: a.user, role: 'authenticated' })]);
  await q(`set local role ${a === 'anon' ? 'anon' : 'authenticated'}`);
}

/** Local development: a real Postgres engine in .data/pg with the same migrations and the same security rules as production. */
async function local(): Promise<Driver> {
  const { PGlite, types } = await import('@electric-sql/pglite');
  const dir = path.join(process.cwd(), '.data'); mkdirSync(dir, { recursive: true });
  const keep = (v: string) => v;
  const db = new PGlite(path.join(dir, 'pg'), { parsers: { [types.DATE]: keep, [types.TIMESTAMPTZ]: (v: string) => new Date(v).toISOString(), [types.NUMERIC]: keep } });
  await db.waitReady; await db.exec('create schema if not exists _local; create table if not exists _local.done (name text primary key)');
  const done = new Set((await db.query<{ name: string }>('select name from _local.done')).rows.map((r) => r.name)); const root = path.join(process.cwd(), 'supabase');
  const files = ['local/00_supabase_shim.sql', ...readdirSync(path.join(root, 'migrations')).sort().map((f) => `migrations/${f}`)];
  if (existsSync(path.join(process.cwd(), 'private/plan.sql'))) files.push('../private/plan.sql'); // company planning data, never committed
  if (existsSync(path.join(process.cwd(), 'private/establishment.sql'))) files.push('../private/establishment.sql');
  for (const f of files) if (!done.has(f)) await db.transaction(async (t) => { await t.exec(readFileSync(path.join(root, f), 'utf8')); await t.query('insert into _local.done values ($1)', [f]); });
  for (const [seat, id] of Object.entries(LOCAL_USERS)) { await db.query('insert into auth.users values ($1,$2) on conflict do nothing', [id, `shareholder-${seat.toLowerCase()}@local.test`]); await db.query('update public.members set user_id=$1 where seat=$2 and user_id is null', [id, seat]); }
  return { tx: (actor, fn) => db.transaction(async (t) => { const q: Q = async (s, p) => (await t.query(s, p as unknown[])).rows as never; await enter(q, actor); return fn(q); }) as never };
}

/** Cloudflare Workers may not reuse a connection opened by another request, so each transaction there opens and closes its own. */
const worker = process.env.OMNEX_HOST === 'cloudflare';
/** On Workers the database is reached through Hyperdrive (binding HYPERDRIVE, var OMNEX_DB=hyperdrive), which checks Supabase's certificate itself (verify-full with the uploaded Supabase root CA). Workers cannot check a private CA directly. */
export const viaHyperdrive = worker && process.env.OMNEX_DB === 'hyperdrive';
/** Anywhere else the server certificate is always checked: against DATABASE_CA (Supabase's root certificate, PEM) when set, otherwise against the public roots. */
const tls = () => (process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true } : ('verify-full' as const));
/** Production: Supabase Postgres. The role is switched per transaction, so RLS applies to every query. */
async function remote(url: string | null): Promise<Driver> {
  const { default: postgres } = await import('postgres'); const keep = (v: string) => v;
  const types = { date: { to: 1082, from: [1082], serialize: keep, parse: keep }, ts: { to: 1184, from: [1184], serialize: keep, parse: (v: string) => new Date(v).toISOString() } };
  const open = () => {
    if (!url) { // Hyperdrive: a fresh local connection per request; Hyperdrive pools and encrypts the link to Supabase
      const hd = bindings()?.HYPERDRIVE; if (!hd) throw new Error('The HYPERDRIVE binding is missing');
      return postgres(hd.connectionString, { prepare: false, max: 1, fetch_types: false, idle_timeout: 20, types });
    }
    return postgres(url, { prepare: false, max: worker ? 1 : 5, idle_timeout: 20, ssl: tls(), types });
  };
  const shared = worker ? null : open();
  return { async tx(actor, fn) {
    const sql = shared ?? open();
    try { return await sql.begin(async (t) => { const q: Q = async (s, p) => (await t.unsafe(s, (p ?? []) as never[])) as never; await enter(q, actor); return fn(q); }) as never; }
    finally { if (!shared) await sql.end({ timeout: 5 }).catch(() => {}); }
  } };
}

const g = globalThis as unknown as { __omx?: Promise<Driver> };
function driver() {
  if (g.__omx) return g.__omx;
  if (viaHyperdrive) g.__omx = remote(null); else if (process.env.DATABASE_URL) g.__omx = remote(process.env.DATABASE_URL); else if (isLocal) g.__omx = local(); else throw new Error('DATABASE_URL is not set');
  g.__omx.catch(() => { g.__omx = undefined; }); return g.__omx;
}
export async function tx<T>(actor: Actor, fn: (q: Q) => Promise<T>): Promise<T> { return (await driver()).tx(actor, fn); }

/** Turn a database refusal into something a person can act on. Rule messages are written in 0002_rules.sql. */
export function friendly(e: unknown): string {
  const x = e as { code?: string; message?: string };
  if (x?.code === 'P0001') return x.message!; if (x?.code === '23505') return 'That number or vote is already recorded.'; if (x?.code === '42501') return 'Your account is not allowed to do that.';
  if (x?.code === '23514' || x?.code === '22P02' || x?.code === '23502' || x?.code === '22007') return 'One of the values is missing or not valid. Check the form and try again.'; if (x?.code === '23503') return 'The linked record does not exist.';
  console.error(e); return 'It could not be saved. Nothing was changed, so please try again.';
}
