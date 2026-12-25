'use client';
import { useActionState } from 'react';
import { codeAction, enrolAction, signOutAction } from '../actions';
import { ActionForm } from '../ui';
const Code = ({ factor, next }: { factor?: string; next?: string }) => <ActionForm action={codeAction} className="mt-7 grid gap-5">{factor && <input type="hidden" name="factor" value={factor} />}{next && <input type="hidden" name="next" value={next} />}<label className="field">6-digit code<input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus /></label><button className="btn btn-pri">Continue</button></ActionForm>;
/** The step after the password. Every account needs an authenticator app. */
export function Second({ step, next }: { step: 'code' | 'setup'; next?: string }) {
  const [e, start, busy] = useActionState(enrolAction, null);
  return <>{step === 'code' ? <><p className="mt-3 text-soft">Open your authenticator app and enter the code for OMNEX.</p><Code next={next} /></>
    : e?.factor ? <><p className="mt-3 text-soft">Scan this with an authenticator app, such as Google Authenticator or your phone’s password app. Then enter the code it shows.</p>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={e.qr} alt="QR code for your authenticator app" width={200} height={200} className="mt-6 rounded-[4px] bg-white p-3" /><p className="mt-4 text-[15px] text-soft">Cannot scan it? Type this key instead: <span className="break-all font-semibold text-ink">{e.secret}</span></p><Code factor={e.factor} next={next} /></>
    : <><p className="mt-3 text-soft">Your password is correct. This dashboard also needs a code from your phone, so a stolen password is not enough to get in.</p><form action={start} className="mt-7"><button disabled={busy} className="btn btn-pri">Set up my phone</button><p role="alert" className="mt-3 text-[15px] text-bad">{e?.error}</p></form></>}
    <form action={signOutAction} className="mt-6"><button className="min-h-11 text-[15px] text-soft underline underline-offset-4 hover:text-ink">Use another account</button></form></>;
}
