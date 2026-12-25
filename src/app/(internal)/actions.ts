'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { signInReady, asMember, localSignIn, requireMember, signOut, supabase } from '@/lib/auth';
import { friendly, isLocal } from '@/lib/db';
import { bySlug, parse, resources } from '@/lib/resources';
import { drop, put } from '@/lib/storage';
import { MAX_BYTES, sniff } from '@/lib/enquiry';
import { requireChecked } from './dashboard/requests-sync';

export type State = { error?: string; ok?: string; field?: string } | null;
const ID = /^[0-9a-f-]{36}$/;
/** table: a change to a website request first waits for the erasure check, so a restored copy is never edited unchecked. */
async function run(fn: () => Promise<void>, ok: string, table?: string): Promise<State> { try { if (table === 'enquiries') await requireChecked(); await fn(); } catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; } revalidatePath('/dashboard', 'layout'); return { ok }; }

export async function signInAction(_: State, fd: FormData): Promise<State> {
  if (isLocal) { await localSignIn(String(fd.get('seat'))); redirect('/dashboard'); }
  if (!signInReady) return { error: 'The dashboard is not connected on this site yet.' };
  const { error } = await (await supabase()).auth.signInWithPassword({ email: String(fd.get('email') ?? ''), password: String(fd.get('password') ?? '') });
  if (error) return { error: 'The email or password is not correct.' }; redirect('/login');
}
/** Second step. With no `factor` the code belongs to the app this person already set up. */
export async function codeAction(_: State, fd: FormData): Promise<State> {
  const code = String(fd.get('code') ?? '').replace(/\s/g, ''); if (!/^\d{6}$/.test(code)) return { error: 'Enter the 6 digits from your app.' };
  const mfa = (await supabase()).auth.mfa; const { data } = await mfa.listFactors(); const given = String(fd.get('factor') ?? '');
  const factor = data?.totp[0]?.id ?? (data?.all.some((f) => f.id === given) ? given : null); if (!factor) return { error: 'Sign in again, then set up your app.' };
  const { error } = await mfa.challengeAndVerify({ factorId: factor, code }); if (error) return { error: 'That code did not work. Wait for the next one and try again.' }; redirect(fd.get('next') === '/dashboard/password' ? '/dashboard/password' : '/dashboard');
}
/** The service sends the picture as unescaped SVG, which a browser cuts off at the first #. */
const svgUrl = (s: string) => `data:image/svg+xml,${encodeURIComponent(s.slice(s.indexOf('<svg')))}`;
export type Enrol = { error?: string; factor?: string; qr?: string; secret?: string } | null;
export async function enrolAction(_: Enrol): Promise<Enrol> {
  if (isLocal || !signInReady) return { error: 'Not available here.' }; const mfa = (await supabase()).auth.mfa; const { data } = await mfa.listFactors(); if (data?.totp.length) return { error: 'An app is already set up for this account. Reload the page and enter its code.' };
  for (const f of data?.all ?? []) await mfa.unenroll({ factorId: f.id }); // unfinished attempts only
  const { data: made, error } = await mfa.enroll({ factorType: 'totp', friendlyName: 'Dashboard', issuer: 'OMNEX' }); if (error || !made) return { error: 'It could not be started. Sign in again and retry.' };
  return { factor: made.id, qr: svgUrl(made.totp.qr_code), secret: made.totp.secret };
}
export async function signOutAction() { await signOut(); redirect('/login'); }

export async function saveAction(slug: string, id: string | null, _: State, fd: FormData): Promise<State> {
  const r = bySlug(slug); if (!r || (id && !ID.test(id)) || (!id && r.noCreate)) return { error: 'Unknown record.' };
  const { values, error, field } = parse(r, fd, !!id); if (error) return { error, field }; const k = Object.keys(values), v = Object.values(values); let made = '';
  const res = await run(() => asMember(async (q) => {
    if (id) { const rows = await q(`update public.${r.table} set ${k.map((c, i) => `${c}=$${i + 1}`).join(', ')} where id=$${k.length + 1} returning id`, [...v, id]); if (!rows.length) throw { code: '42501' }; }
    else made = (await q<{ id: string }>(`insert into public.${r.table} (${k.join(', ')}) values (${k.map((_, i) => `$${i + 1}`).join(', ')}) returning id`, v))[0].id;
  }), 'Saved.', r.table);
  if (made) redirect(`/dashboard/${slug}/${made}`); return res;
}
export async function statusAction(slug: string, id: string, _: State, fd: FormData): Promise<State> {
  const r = bySlug(slug); const to = String(fd.get('to')); const allowed = r?.statuses ?? (slug === 'decisions' ? ['withdrawn'] : []); if (!r?.status || !ID.test(id) || !allowed.includes(to)) return { error: 'Unknown status.' };
  return run(() => asMember(async (q) => { if (!(await q(`update public.${r.table} set ${r.status}=$1 where id=$2 returning id`, [to, id])).length) throw { code: '42501' }; }), 'Status updated.', r!.table);
}
export async function archiveAction(slug: string, id: string): Promise<void> { const r = bySlug(slug); if (!r?.archive || !ID.test(id)) return; const x = await run(() => asMember(async (q) => { await q(`update public.${r.table} set archived_at=now() where id=$1`, [id]); }), '', r.table); if (!x?.error) redirect(`/dashboard/${slug}`); }
export async function voteAction(id: string, _: State, fd: FormData): Promise<State> { const c = String(fd.get('choice')); if (!ID.test(id) || !['approve', 'reject'].includes(c)) return { error: 'Choose approve or reject.' }; const note = String(fd.get('comment') ?? '').trim().slice(0, 1000); if (c === 'reject' && !note) return { error: 'Say why you are rejecting it, so the others can respond.' }; return run(() => asMember(async (q) => { await q('insert into public.votes (decision_id, choice, comment) values ($1,$2,$3)', [id, c, note || null]); }), 'Your vote is recorded. Votes cannot be changed.'); }
export async function commentAction(table: string, id: string, _: State, fd: FormData): Promise<State> { const b = String(fd.get('body') ?? '').trim(); if (!resources.some((r) => r.comments && r.table === table) || !ID.test(id)) return { error: 'Unknown record.' }; if (!b) return { error: 'Write something first.' }; return run(() => asMember(async (q) => { await q('insert into public.comments (table_name, row_id, body) values ($1,$2,$3)', [table, id, b.slice(0, 4000)]); }), 'Comment added.', table); }
export async function dependencyAction(id: string, _: State, fd: FormData): Promise<State> { const d = String(fd.get('depends_on')); if (!ID.test(id) || !ID.test(d)) return { error: 'Choose a task.' }; return run(() => asMember(async (q) => { await q('insert into public.task_dependencies values ($1,$2)', [id, d]); }), 'Dependency added.'); }
export async function setupDependencyAction(id: string, _: State, fd: FormData): Promise<State> {
  const add = String(fd.get('depends_on') ?? ''), off = String(fd.get('remove') ?? ''); if (!ID.test(id) || !ID.test(off || add)) return { error: 'Choose an item.' };
  return run(() => asMember(async (q) => { if (off) { if (!(await q('delete from public.setup_dependencies where item_id=$1 and depends_on=$2 returning item_id', [id, off])).length) throw { code: '42501' }; } else await q('insert into public.setup_dependencies values ($1,$2)', [id, add]); }), off ? 'Removed.' : 'Added.');
}
export async function setupConfirmAction(id: string, _: State, fd: FormData): Promise<State> {
  const note = String(fd.get('note') ?? '').trim().slice(0, 1000), round = String(fd.get('round')); if (!ID.test(id) || !/^\d{1,9}$/.test(round)) return { error: 'Unknown record.' };
  return run(() => asMember(async (q) => {
    // Refuse a confirmation of something the person has not seen, if the item changed while the page was open.
    const [i] = await q<{ round: number }>('select round from public.setup_items where id=$1', [id]); if (!i || i.round !== Number(round)) throw { code: 'P0001', message: 'This item changed after you opened it. Reload the page, check it again, then confirm.' };
    if (fd.get('go') === 'back') { if (!note) throw { code: 'P0001', message: 'Say what is missing, so it can be fixed.' }; await q("update public.setup_items set status='in_progress' where id=$1 and status='review'", [id]); await q("insert into public.comments (table_name, row_id, body) values ('setup_items',$1,$2)", [id, `Sent back: ${note}`]); }
    else await q('insert into public.setup_confirmations (item_id, note) values ($1,$2)', [id, note || null]);
  }), fd.get('go') === 'back' ? 'Sent back.' : 'Your confirmation is recorded.');
}
export async function setupStartAction(_: State, fd: FormData): Promise<State> { const d = String(fd.get('setup_starts') ?? '').trim(); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'Enter a date.' }; return run(() => asMember(async (q) => { if (!(await q('update public.settings set setup_starts=$1 where id=1 returning id', [d || null])).length) throw { code: '42501' }; }), 'Saved.'); }
export async function settingsAction(_: State, fd: FormData): Promise<State> {
  const d = String(fd.get('launch_date') ?? '').trim(), s = String(fd.get('spend_threshold') ?? '').replace(/,/g, '').trim(); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'Enter a launch date.' }; if (s && !/^\d{1,12}(\.\d{1,2})?$/.test(s)) return { error: 'Enter the limit as a number.' };
  return run(() => asMember(async (q) => { if (!(await q('update public.settings set launch_date=$1, spend_threshold=$2 where id=1 returning id', [d || null, s || null])).length) throw { code: '42501' }; }), 'Saved.');
}
export async function uploadAction(_: State, fd: FormData): Promise<State> {
  const item = String(fd.get('setup_id') ?? ''), deal = String(fd.get('agreement_id') ?? ''); if ((item && !ID.test(item)) || (deal && !ID.test(deal)) || (item && deal)) return { error: 'Unknown record.' }; const f = fd.get('file'); const folder = String(fd.get('folder')); if (!(f instanceof File) || !f.size) return { error: 'Choose a file.' }; if (f.size > MAX_BYTES) return { error: 'The file is larger than 10 MB.' }; if (!['corporate', 'commercial', 'operational', 'general'].includes(folder)) return { error: 'Choose a folder.' };
  const b = new Uint8Array(await f.arrayBuffer()); const mime = sniff(b); if (!mime) return { error: 'Use a PDF, JPG, PNG or WebP file.' }; let key = '';
  const r = await run(() => asMember(async (q, m) => { if (m.role !== 'shareholder') throw { code: '42501' }; key = await put(b, mime); await q('insert into public.files (name, mime, size, path, folder, setup_id, agreement_id) values ($1,$2,$3,$4,$5,$6,$7)', [f.name.slice(0, 160), mime, f.size, key, folder, item || null, deal || null]); }), 'Uploaded.'); if (r?.error && key) await drop(key); return r;
}
/** Sends a reset link. The answer is the same whether or not the address has an account. */
export async function resetRequestAction(_: State, fd: FormData): Promise<State> {
  if (isLocal || !signInReady) return { error: 'Not available here.' }; const email = String(fd.get('email') ?? '').trim().slice(0, 200); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Enter your email address.' };
  const site = process.env.NEXT_PUBLIC_SITE_URL; const { error } = await (await supabase()).auth.resetPasswordForEmail(email, site ? { redirectTo: `${site}/auth/confirm` } : undefined);
  if (error && error.status === 429) return { error: 'Too many requests. Wait an hour and try again.' }; if (error) console.error('Reset link failed', error.message);
  return { ok: 'If that address has an account, a link is on its way. It works once and expires soon.' };
}
/** New password. Only reachable after the password reset link and the authenticator code, or when already signed in. */
export async function passwordAction(_: State, fd: FormData): Promise<State> {
  if (isLocal || !signInReady) return { error: 'Not available here.' }; await requireMember(); const a = String(fd.get('password') ?? ''), b = String(fd.get('again') ?? '');
  if (a.length < 12) return { error: 'Use at least 12 characters.', field: 'password' }; if (a.length > 72) return { error: 'Use at most 72 characters.', field: 'password' }; if (a !== b) return { error: 'The two passwords are not the same.', field: 'again' };
  const { error } = await (await supabase()).auth.updateUser({ password: a }); if (error) return { error: error.code === 'same_password' ? 'Choose a password you have not used here before.' : error.code === 'weak_password' ? 'That password is too easy to guess. Choose a longer one.' : 'It could not be changed. Sign in again and retry.' };
  return { ok: 'Your password is changed.' };
}
/** Lost authenticator, step 1: a shareholder asks for another person's app to be reset. */
export async function mfaResetAskAction(_: State, fd: FormData): Promise<State> {
  const who = String(fd.get('member') ?? ''), reason = String(fd.get('reason') ?? '').trim().slice(0, 500); if (!ID.test(who)) return { error: 'Choose a person.' }; if (reason.length < 3) return { error: 'Say what happened, for example: phone lost.' };
  return run(() => asMember(async (q) => { await q('insert into public.mfa_resets (member_id, reason) values ($1,$2)', [who, reason]); }), 'Asked. A second owner has to agree before the app is removed.');
}
/** Step 2: a second shareholder agrees, and the server removes the person's app so they set up a new one at their next sign-in. */
export async function mfaResetAgreeAction(id: string, _: State, __?: FormData): Promise<State> {
  if (!ID.test(id)) return { error: 'Unknown record.' }; if (isLocal || !process.env.SUPABASE_SECRET_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) return { error: 'This needs the live sign-in service and its secret key on the server.' };
  // Three steps, because removing the app at the sign-in service cannot be rolled back with the database:
  // 1) record the agreement and commit it, 2) remove the app, 3) mark the reset done. If step 2 or 3 fails, the reset stays agreed and the same owner presses the button again.
  return run(async () => {
    const u = await asMember(async (q, m) => {
      const [r] = await q<{ confirmed_by: string | null }>('select confirmed_by from public.mfa_resets where id=$1 and done_at is null', [id]); if (!r) throw { code: '42501' };
      if (!r.confirmed_by) await q('update public.mfa_resets set confirmed_by=$2 where id=$1', [id, m.id]);
      const [{ u }] = await q<{ u: string | null }>('select app.mfa_reset_user($1) u', [id]); if (!u) throw { code: '42501' }; return u;
    });
    const { createClient } = await import('@supabase/supabase-js'); const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin.mfa;
    const { data, error } = await admin.listFactors({ userId: u }); if (error) throw error;
    for (const f of data?.factors ?? []) { const { error: e } = await admin.deleteFactor({ id: f.id, userId: u }); if (e) throw e; }
    await asMember((q) => q('select app.finish_mfa_reset($1)', [id]));
  }, 'Done. They set up a new app the next time they sign in with their password.');
}
