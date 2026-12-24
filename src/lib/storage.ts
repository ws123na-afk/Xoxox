import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { bindings } from './cloudflare';
import { isLocal } from './db';
const BUCKET = 'private'; const root = () => path.join(process.cwd(), '.data', 'files'); const OK = /^[0-9a-f-]{36}$/;
const bucket = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } }).storage.from(BUCKET);
/** Files get a random name. The original name lives only in the database. */
export async function put(bytes: Uint8Array, mime: string) {
  const key = randomUUID(); const r2 = bindings()?.FILES; if (r2) await r2.put(key, bytes, { httpMetadata: { contentType: mime } }); else if (isLocal) { await mkdir(root(), { recursive: true }); await writeFile(path.join(root(), key), bytes); } else { const { error } = await bucket().upload(key, bytes, { contentType: mime }); if (error) throw error; } return key;
}
export async function get(key: string): Promise<Uint8Array> { if (!OK.test(key)) throw new Error('bad key'); const r2 = bindings()?.FILES; if (r2) { const o = await r2.get(key); if (!o) throw new Error('missing file'); return new Uint8Array(await o.arrayBuffer()); } if (isLocal) return readFile(path.join(root(), key)); const { data, error } = await bucket().download(key); if (error) throw error; return new Uint8Array(await data.arrayBuffer()); }
export async function drop(key: string) { if (!OK.test(key)) return; const r2 = bindings()?.FILES; if (r2) await r2.delete(key); else if (isLocal) await unlink(path.join(root(), key)).catch(() => {}); else await bucket().remove([key]); }
