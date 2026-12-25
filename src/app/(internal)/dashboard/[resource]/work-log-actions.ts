'use server';
import { revalidatePath } from 'next/cache';
import { asMember } from '@/lib/auth';
import { friendly } from '@/lib/db';
import type { State } from '../../actions';

/** Return a work log with a note. The database checks that a shareholder who did not write it does this, and that the note is there. */
export async function workLogReturnAction(id: string, _: State, fd: FormData): Promise<State> {
  const note = String(fd.get('review_note') ?? '').trim().slice(0, 4000);
  if (!/^[0-9a-f-]{36}$/.test(id)) return { error: 'Unknown record.' };
  if (!note) return { error: 'Say what needs to change, so the author can fix it.', field: 'review_note' };
  try {
    await asMember(async (q) => { if (!(await q("update public.work_logs set status='returned', review_note=$1 where id=$2 returning id", [note, id])).length) throw { code: '42501' }; });
  } catch (e) { if ((e as { digest?: string })?.digest?.startsWith('NEXT_')) throw e; return { error: friendly(e) }; }
  revalidatePath('/dashboard', 'layout'); return { ok: 'Returned with your note.' };
}
