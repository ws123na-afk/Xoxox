import 'server-only';
import { current } from '@/content/legal';
import { bindings } from './cloudflare';
import { tx } from './db';
import type { Enquiry } from './enquiry-schema';
const cols = ['kind', 'name', 'email', 'company', 'phone', 'country', 'category', 'make', 'model', 'part_number', 'vin', 'quantity', 'message', 'locale'] as const;
export type Stored = { name: string; mime: string; size: number; path: string };
const LIMIT = 6;

/** True when this network has already sent its share this hour. Checked before files are uploaded; D1 enforces it again on insert. */
export async function overLimit(hash: string) {
  const db = bindings()?.DB;
  if (db) return ((await db.prepare("select count(*) n from enquiries where ip_hash = ? and created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 hour')").bind(hash).first<number>('n')) ?? 0) >= LIMIT;
  const [{ n }] = await tx('system', (q) => q<{ n: number }>("select count(*)::int n from public.enquiries where ip_hash=$1 and created_at > now() - interval '1 hour'", [hash])); return n >= LIMIT;
}
/** The reference of a request already saved under this key, so a retried Send returns it instead of saving a copy. */
export async function priorRequest(key?: string) {
  const db = bindings()?.DB; if (!key || !db) return null;
  return (await db.prepare('select reference from enquiries where submit_key = ?').bind(key).first<string>('reference')) ?? null;
}
/** Stores the request and its files together or not at all, and returns the reference the database issued. */
export async function saveRequest(e: Enquiry, hash: string, files: Stored[]): Promise<string> {
  const db = bindings()?.DB; const values = cols.map((k) => e[k] || null); // the key guards against copies on D1 only; local Postgres has no column for it
  if (db) {
    const id = crypto.randomUUID();
    const res = await db.batch<{ reference: string }>([
      db.prepare(`insert into enquiries (id, ${cols.join(', ')}, ip_hash, submit_key, privacy_version) values (${Array(cols.length + 4).fill('?').join(', ')})`).bind(id, ...values, hash, e.key ?? null, current.id), // the privacy notice version shown on the form
      ...files.map((f) => db.prepare('insert into files (name, mime, size, path, enquiry_id) values (?, ?, ?, ?, ?)').bind(f.name, f.mime, f.size, f.path, id)),
      db.prepare('select reference from enquiries where id = ?').bind(id),
    ]);
    return res[res.length - 1].results[0].reference;
  }
  return tx('system', async (q) => {
    await q('select pg_advisory_xact_lock(hashtext($1))', [hash]); // requests sent at the same moment are counted one after another
    if ((await q<{ n: number }>("select count(*)::int n from public.enquiries where ip_hash=$1 and created_at > now() - interval '1 hour'", [hash]))[0].n >= LIMIT) throw new Error('rate');
    const [row] = await q<{ id: string; reference: string }>(`insert into public.enquiries (${cols.join(',')}, ip_hash) values (${cols.map((_, i) => `$${i + 1}`).join(',')}, $${cols.length + 1}) returning id, reference`, [...values, hash]);
    for (const f of files) await q("insert into public.files (name, mime, size, path, folder, enquiry_id) values ($1,$2,$3,$4,'enquiry',$5)", [f.name, f.mime, f.size, f.path, row.id]); return row.reference;
  });
}
