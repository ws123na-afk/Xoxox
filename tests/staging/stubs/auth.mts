// Staging stand-in for src/lib/auth.ts: Supabase sign-in is replaced by a chosen member. Everything after sign-in is the real code
// path: tx() sets the authenticated role and the member's id, so row-level security and the SQL rules apply as in production.
import { tx, type Q } from '../../../src/lib/db.ts';
export type Member = { id: string; seat: 'A' | 'B' | 'C' | null; role: 'shareholder' | 'staff'; display_name: string; user: string };
const g = globalThis as unknown as { __member?: Member | null };
export const signInReady = true;
export async function currentMember() { return g.__member ?? null; }
export async function requireMember() { if (!g.__member) throw Object.assign(new Error('NEXT_REDIRECT /login'), { digest: 'NEXT_REDIRECT' }); return g.__member; }
export async function asMember<T>(fn: (q: Q, m: Member) => Promise<T>) { const m = await requireMember(); return tx({ user: m.user }, (q) => fn(q, m)); }
export async function signOut() { g.__member = null; }
export const supabase = async () => { throw new Error('not in staging'); };
export const localSignIn = async () => { throw new Error('not in staging'); };
export async function secondStep() { return null; }
