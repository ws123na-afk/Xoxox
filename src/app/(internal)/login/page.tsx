import { redirect } from 'next/navigation';
import { currentMember, secondStep, signInReady } from '@/lib/auth';
import { isLocal } from '@/lib/db';
import { Wordmark } from '@/components/Mark';
import { ActionForm, Join } from '../ui';
import { Second } from './second';
import { signInAction } from '../actions';
export const dynamic = 'force-dynamic';
import Link from 'next/link';
export default async function Login({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const reset = (await searchParams).reset === '1';
  if (await currentMember()) redirect(reset ? '/dashboard/password' : '/dashboard'); const step = await secondStep();
  return <main className="grid min-h-svh lg:grid-cols-[1.15fr_1fr]"><div className="night door"><Join pct={100} /></div><div className="grid place-items-center p-6 py-12"><div className="w-full max-w-[420px]"><Wordmark sub /><h1 className="mt-10 text-[34px]">{step ? 'One more step' : 'Sign in'}</h1>
    {step ? <Second step={step} next={reset ? '/dashboard/password' : undefined} /> : !signInReady ? <p className="mt-3 text-soft">The dashboard is not connected on this site yet.</p> : isLocal ? <><p className="mb-6 mt-3 text-soft">Local test mode. Choose a seat to see the dashboard as that shareholder. This screen is replaced by email and password once the live database is connected.</p><ActionForm action={signInAction} className="grid gap-3">{(['A', 'B', 'C'] as const).map((s) => <button key={s} name="seat" value={s} className="btn btn-sec w-full">Shareholder {s}</button>)}</ActionForm></>
      : <ActionForm action={signInAction} className="mt-7 grid gap-5"><label className="field">Email<input id="email" name="email" type="email" autoComplete="username" required /></label><label className="field">Password<input id="password" name="password" type="password" autoComplete="current-password" required /></label><button className="btn btn-pri">Sign in</button></ActionForm>}
    {!step && signInReady && !isLocal && <Link href="/login/forgot" className="mt-6 inline-flex min-h-11 items-center text-[15px] text-soft underline underline-offset-4 hover:text-ink">Forgot your password?</Link>}
  </div></div></main>;
}
