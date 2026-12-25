import { requireMember, signInReady } from '@/lib/auth';
import { isLocal } from '@/lib/db';
import { Head, Panel } from '../../parts';
import { ActionForm } from '../../ui';
import { passwordAction } from '../../actions';
export const dynamic = 'force-dynamic';
export default async function Password() {
  await requireMember();
  return <><Head t="Change your password" p="At least 12 characters. A long phrase is easier to remember than symbols." />
    <Panel>{isLocal || !signInReady ? <p className="text-soft">Not available in local test mode.</p> : <ActionForm action={passwordAction} className="grid max-w-md gap-5"><label className="field">New password<input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label><label className="field">Type it again<input id="again" name="again" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label><button className="btn btn-pri">Change password</button></ActionForm>}</Panel></>;
}
