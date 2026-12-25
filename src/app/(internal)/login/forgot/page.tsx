import Link from 'next/link';
import { signInReady } from '@/lib/auth';
import { isLocal } from '@/lib/db';
import { Wordmark } from '@/components/Mark';
import { ActionForm, Join } from '../../ui';
import { resetRequestAction } from '../../actions';
export const dynamic = 'force-dynamic';
export default async function Forgot({ searchParams }: { searchParams: Promise<{ bad?: string }> }) {
  const bad = (await searchParams).bad === '1';
  return <main className="grid min-h-svh lg:grid-cols-[1.15fr_1fr]"><div className="night door"><Join pct={100} /></div><div className="grid place-items-center p-6 py-12"><div className="w-full max-w-[420px]"><Wordmark sub /><h1 className="mt-10 text-[34px]">Reset your password</h1>
    {isLocal || !signInReady ? <p className="mt-3 text-soft">Not available here.</p> : <>{bad && <p role="alert" className="mt-3 text-bad">That link has expired or was already used. Ask for a new one.</p>}<p className="mt-3 text-soft">We send a link to your email. After it you still enter the code from your authenticator app, then choose a new password.</p>
      <ActionForm action={resetRequestAction} className="mt-7 grid gap-5"><label className="field">Email<input id="email" name="email" type="email" autoComplete="username" required /></label><button className="btn btn-pri">Send the link</button></ActionForm>
      <p className="mt-6 text-[15px] text-soft">Lost the phone with your authenticator app? Ask another owner to reset it under People and settings.</p></>}
    <Link href="/login" className="mt-6 inline-flex min-h-11 items-center text-[15px] text-soft underline underline-offset-4 hover:text-ink">Back to sign in</Link></div></div></main>;
}
