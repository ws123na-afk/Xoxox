import type { Q } from '@/lib/db';
import { Panel, when } from '../../parts';
import { ActionForm } from '../../ui';
import { mfaResetAgreeAction, mfaResetAskAction } from '../../actions';
type Ask = { id: string; member_id: string; requested_by: string; confirmed_by: string | null; reason: string; created_at: string; name: string; by: string };
export async function recoveryData(q: Q) {
  return { people: await q<{ id: string; display_name: string }>('select id, display_name from members where active and user_id is not null order by seat nulls last, display_name'), open: await q<Ask>('select r.id, r.member_id, r.requested_by, r.confirmed_by, r.reason, r.created_at, m.display_name name, b.display_name by from mfa_resets r join members m on m.id=r.member_id join members b on b.id=r.requested_by where r.done_at is null order by r.created_at') };
}
/** Lost authenticator app: one owner asks, a second one agrees. Shown to shareholders only. */
export function Recovery({ me, data }: { me: string; data: Awaited<ReturnType<typeof recoveryData>> }) {
  const others = data.people.filter((p) => p.id !== me);
  return <Panel t="Lost authenticator app" className="xl:col-span-2"><p className="mb-5 max-w-[62ch] text-soft">If someone loses the phone with their app, one owner asks here and a second owner agrees. Their app is then removed and they set up a new one the next time they sign in with their password. Nobody can reset their own app.</p>
    {data.open.length > 0 && <ul className="mb-6 divide-y divide-line border-y border-line">{data.open.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><span className="font-semibold">{r.name}</span>: {r.reason}<span className="block text-[15px] text-soft">Asked by {r.by}, {when(r.created_at)}</span></span>{r.confirmed_by && r.confirmed_by !== me ? <span className="text-[15px] text-soft">Agreed by another owner, not finished yet</span> : r.requested_by !== me && r.member_id !== me ? <ActionForm action={mfaResetAgreeAction.bind(null, r.id)}><button className="btn btn-sec">{r.confirmed_by ? 'Finish the reset' : 'Agree and reset'}</button></ActionForm> : <span className="text-[15px] text-soft">{r.confirmed_by ? 'Agreed, not finished yet' : 'Waiting for a second owner'}</span>}</li>)}</ul>}
    {others.length ? <ActionForm action={mfaResetAskAction} className="grid max-w-md gap-5"><label className="field">Whose app<select id="mfa-member" name="member" required defaultValue=""><option value="" disabled>Choose a person</option>{others.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}</select></label><label className="field">What happened<input id="mfa-reason" name="reason" required maxLength={500} placeholder="Phone lost" /></label><button className="btn btn-sec">Ask for a reset</button></ActionForm> : <p className="text-soft">No other accounts are linked yet.</p>}
  </Panel>;
}
