'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { signInReady, asMember, localSignIn, signOut, supabase } from '@/lib/auth';
import { friendly, isLocal } from '@/lib/db';
import { bySlug, parse } from '@/lib/resources';
import { drop, put } from '@/lib/storage';
import { MAX_BYTES, sniff } from '@/lib/enquiry';

export type State = { error?: string; ok?: string } | null;
const ID = /^[0-9a-f-]{36}$/;
async function run(fn: () => Promise<void>, ok: string): Promise<State> { try { await fn(); } catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; } revalidatePath('/dashboard', 'layout'); return { ok }; }

export async function signInAction(_: State, fd: FormData): Promise<State> {
  if (isLocal) { await localSignIn(String(fd.get('seat'))); redirect('/dashboard'); }
  if (!signInReady) return { error: 'The dashboard is not connected on this site yet.' };
  const { error } = await (await supabase()).auth.signInWithPassword({ email: String(fd.get('email') ?? ''), password: String(fd.get('password') ?? '') });
  if (error) return { error: 'The email or password is not correct.' }; redirect('/dashboard');
}
export async function signOutAction() { await signOut(); redirect('/login'); }

export async function saveAction(slug: string, id: string | null, _: State, fd: FormData): Promise<State> {
  const r = bySlug(slug); if (!r || (id && !ID.test(id)) || (!id && r.noCreate)) return { error: 'Unknown record.' };
  const { values, error } = parse(r, fd, !!id); if (error) return { error }; const k = Object.keys(values), v = Object.values(values); let made = '';
  const res = await run(() => asMember(async (q) => {
    if (id) { const rows = await q(`update public.${r.table} set ${k.map((c, i) => `${c}=$${i + 1}`).join(', ')} where id=$${k.length + 1} returning id`, [...v, id]); if (!rows.length) throw { code: '42501' }; }
    else made = (await q<{ id: string }>(`insert into public.${r.table} (${k.join(', ')}) values (${k.map((_, i) => `$${i + 1}`).join(', ')}) returning id`, v))[0].id;
  }), 'Saved.');
  if (made) redirect(`/dashboard/${slug}/${made}`); return res;
}
export async function statusAction(slug: string, id: string, _: State, fd: FormData): Promise<State> {
  const r = bySlug(slug); const to = String(fd.get('to')); const allowed = r?.statuses ?? (slug === 'decisions' ? ['withdrawn'] : []); if (!r?.status || !ID.test(id) || !allowed.includes(to)) return { error: 'Unknown status.' };
  return run(() => asMember(async (q) => { if (!(await q(`update public.${r.table} set ${r.status}=$1 where id=$2 returning id`, [to, id])).length) throw { code: '42501' }; }), 'Status updated.');
}
export async function archiveAction(slug: string, id: string): Promise<void> { const r = bySlug(slug); if (!r?.archive || !ID.test(id)) return; const x = await run(() => asMember(async (q) => { await q(`update public.${r.table} set archived_at=now() where id=$1`, [id]); }), ''); if (!x?.error) redirect(`/dashboard/${slug}`); }
export async function voteAction(id: string, _: State, fd: FormData): Promise<State> { const c = String(fd.get('choice')); if (!ID.test(id) || !['approve', 'reject'].includes(c)) return { error: 'Choose approve or reject.' }; const note = String(fd.get('comment') ?? '').trim().slice(0, 1000); if (c === 'reject' && !note) return { error: 'Say why you are rejecting it, so the others can respond.' }; return run(() => asMember(async (q) => { await q('insert into public.votes (decision_id, choice, comment) values ($1,$2,$3)', [id, c, note || null]); }), 'Your vote is recorded. Votes cannot be changed.'); }
export async function commentAction(table: string, id: string, _: State, fd: FormData): Promise<State> { const b = String(fd.get('body') ?? '').trim(); if (!['tasks', 'decisions', 'ledger'].includes(table) || !ID.test(id)) return { error: 'Unknown record.' }; if (!b) return { error: 'Write something first.' }; return run(() => asMember(async (q) => { await q('insert into public.comments (table_name, row_id, body) values ($1,$2,$3)', [table, id, b.slice(0, 4000)]); }), 'Comment added.'); }
export async function dependencyAction(id: string, _: State, fd: FormData): Promise<State> { const d = String(fd.get('depends_on')); if (!ID.test(id) || !ID.test(d)) return { error: 'Choose a task.' }; return run(() => asMember(async (q) => { await q('insert into public.task_dependencies values ($1,$2)', [id, d]); }), 'Dependency added.'); }
export async function settingsAction(_: State, fd: FormData): Promise<State> {
  const d = String(fd.get('launch_date') ?? '').trim(), s = String(fd.get('spend_threshold') ?? '').replace(/,/g, '').trim(); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'Enter a launch date.' }; if (s && !/^\d{1,12}(\.\d{1,2})?$/.test(s)) return { error: 'Enter the limit as a number.' };
  return run(() => asMember(async (q) => { if (!(await q('update public.settings set launch_date=$1, spend_threshold=$2 where id=1 returning id', [d || null, s || null])).length) throw { code: '42501' }; }), 'Saved.');
}
export async function uploadAction(_: State, fd: FormData): Promise<State> {
  const f = fd.get('file'); const folder = String(fd.get('folder')); if (!(f instanceof File) || !f.size) return { error: 'Choose a file.' }; if (f.size > MAX_BYTES) return { error: 'The file is larger than 10 MB.' }; if (!['corporate', 'commercial', 'operational', 'general'].includes(folder)) return { error: 'Choose a folder.' };
  const b = new Uint8Array(await f.arrayBuffer()); const mime = sniff(b); if (!mime) return { error: 'Use a PDF, JPG, PNG or WebP file.' }; let key = '';
  const r = await run(() => asMember(async (q, m) => { if (m.role !== 'shareholder') throw { code: '42501' }; key = await put(b, mime); await q('insert into public.files (name, mime, size, path, folder) values ($1,$2,$3,$4,$5)', [f.name.slice(0, 160), mime, f.size, key, folder]); }), 'Uploaded.'); if (r?.error && key) await drop(key); return r;
}
