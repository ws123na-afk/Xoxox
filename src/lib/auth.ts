import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import { SESSION } from './session';
import { isLocal, LOCAL_USERS, tx, viaHyperdrive, type Q } from './db';

export type Member = { id: string; seat: 'A' | 'B' | 'C' | null; role: 'shareholder' | 'staff'; display_name: string; user: string };
/** False on a host where the dashboard's sign-in service has not been set up. */
export const signInReady = isLocal || !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && (process.env.DATABASE_URL || viaHyperdrive));
const COOKIE = 'omx_local';
function secret() { const f = path.join(process.cwd(), '.data', 'secret'); if (!existsSync(f)) { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 }); } return readFileSync(f, 'utf8'); }
const sign = (s: string) => createHmac('sha256', secret()).update(s).digest('hex');

export async function supabase() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { cookieOptions: SESSION, cookies: { getAll: () => jar.getAll(), setAll: (all) => { try { all.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* read-only in a page render; proxy.ts refreshes instead */ } } } });
}
export async function localSignIn(seat: string) {
  if (!isLocal || !(seat in LOCAL_USERS)) throw new Error('Local sign-in is disabled');
  (await cookies()).set(COOKIE, `${seat}.${sign(seat)}`, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 12 });
}
export async function signOut() { if (isLocal) (await cookies()).delete(COOKIE); else await (await supabase()).auth.signOut(); }

async function userId(): Promise<string | null> {
  if (isLocal) {
    const [seat, mac] = ((await cookies()).get(COOKIE)?.value ?? '').split('.'); if (!seat || !mac || !(seat in LOCAL_USERS)) return null;
    const a = Buffer.from(mac), b = Buffer.from(sign(seat)); return a.length === b.length && timingSafeEqual(a, b) ? LOCAL_USERS[seat as 'A'] : null;
  }
  if (!signInReady) return null;
  const sb = await supabase(); const { data } = await sb.auth.getUser(); if (!data.user) return null; // verified with the auth server, not read from the cookie
  const { data: level } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); return level?.currentLevel === 'aal2' ? data.user.id : null; // a password alone opens nothing
}
/** Which second step a person with a correct password still has to do: enter a code, or set up the app first. */
export async function secondStep(): Promise<'code' | 'setup' | null> {
  if (isLocal || !signInReady) return null; const sb = await supabase(); const { data } = await sb.auth.getUser(); if (!data.user) return null;
  const { data: level } = await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (!level || level.currentLevel === 'aal2') return null; return level.nextLevel === 'aal2' ? 'code' : 'setup';
}
export const currentMember = cache(async (): Promise<Member | null> => {
  const u = await userId(); if (!u) return null;
  const [m] = await tx({ user: u }, (q) => q<Omit<Member, 'user'>>('select id, seat, role, display_name from members where user_id = $1 and active', [u])); return m ? { ...m, user: u } : null;
});
export async function requireMember() { const m = await currentMember(); if (!m) redirect('/login'); return m; }
/** Run queries as the signed-in member. RLS and rule triggers decide what is allowed. */
export async function asMember<T>(fn: (q: Q, m: Member) => Promise<T>) { const m = await requireMember(); return tx({ user: m.user }, (q) => fn(q, m)); }
