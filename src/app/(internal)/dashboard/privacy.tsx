import type { Q } from '@/lib/db';
import { label } from '@/lib/resources';
import { day, Panel, today, when } from '../parts';
import { ActionForm } from '../ui';
import { approveErasureAction, askReleaseAction, eraseAction, holdAction, releaseHoldAction, reviewHoldAction } from './privacy-actions';

type Rec = Record<string, unknown>;
export const HOLD_KINDS = ['order', 'contract', 'dispute', 'investigation', 'legal'] as const;
export type Hold = { id: string; kind: string; note: string; review_by: string; created_by: string; release_asked_by: string | null; release_reason: string | null; review_due: boolean };

/** Privacy of one request, for shareholders: holds, erasure approvals and the log. */
export async function requestPrivacyData(q: Q, id: string) {
  const [s] = await q<{ need: number; days: number }>("select (select coalesce(value,1) from privacy_settings where key='erase_approvals') need, (select coalesce(value,7) from privacy_settings where key='erase_approval_days') days");
  return { holds: await q<Hold>('select id, kind, note, review_by::text review_by, created_by, release_asked_by, release_reason, review_due from holds_open where enquiry_id=$1 order by created_at', [id]),
    approvals: await q<{ member_id: string; at: string }>("select member_id, max(at)::text at from privacy_log where enquiry_id=$1 and action='erase' and at > now() - make_interval(days => $2) group by member_id", [id, s.days]),
    log: await q<{ at: string; action: string; member_id: string | null; reason: string }>('select at::text at, action, member_id, reason from privacy_log where enquiry_id=$1 order by id desc limit 20', [id]), need: s.need, days: s.days };
}
const inMonths = (n: number) => { const d = new Date(`${today()}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const Why = ({ name = 'reason', ph }: { name?: string; ph: string }) => <label className="field">Why<input id={`p-${name}-${ph.length}`} name={name} required minLength={3} maxLength={300} placeholder={ph} /><span className="font-normal text-soft">No names, emails or phone numbers here.</span></label>;

export function HoldRow({ h, me, who }: { h: Hold; me: string; who: (x: unknown) => string }) {
  return <li className="grid gap-3 py-4"><p><span className="font-semibold">{label(h.kind)}</span>: {h.note}<span className="block text-[15px] text-soft">Placed by {who(h.created_by)}. {h.review_due ? <b className="text-warn">Review due {day(h.review_by)}</b> : `Review by ${day(h.review_by)}`}.</span></p>
    <details><summary className="cursor-pointer text-[15px] text-accent-text underline underline-offset-4">Review it</summary><ActionForm action={reviewHoldAction.bind(null, h.id)} className="mt-3 grid max-w-md gap-3"><Why name="note" ph="Still needed: claim open" /><label className="field">Next review<input id={`rv-${h.id}`} name="review_by" type="date" required defaultValue={inMonths(3)} /></label><button className="btn btn-sec justify-self-start">Record review</button></ActionForm></details>
    {h.release_asked_by ? h.release_asked_by === me ? <p className="text-[15px] text-soft">You asked to release it ({h.release_reason}). A second shareholder releases it.</p>
      : <div className="grid gap-2"><p className="text-[15px]">{who(h.release_asked_by)} asked to release it: {h.release_reason}</p><ActionForm action={releaseHoldAction.bind(null, h.id)}><button className="btn btn-sec">Release the hold</button></ActionForm></div>
      : <details><summary className="cursor-pointer text-[15px] text-accent-text underline underline-offset-4">Ask to release it</summary><ActionForm action={askReleaseAction.bind(null, h.id)} className="mt-3 grid max-w-md gap-3"><Why ph="Claim settled" /><button className="btn btn-sec justify-self-start">Ask to release</button></ActionForm></details>}</li>;
}

export function RequestPrivacy({ id, row, data, me, who }: { id: string; row: Rec; data: Awaited<ReturnType<typeof requestPrivacyData>>; me: string; who: (x: unknown) => string }) {
  const erased = !!row.erased_at, kept = !!row.keep_reason, mine = data.approvals.some((a) => a.member_id === me), enough = data.approvals.length >= data.need;
  return <Panel t="Privacy"><dl className="mb-5 grid gap-2 text-[15px]"><div className="flex justify-between gap-4"><dt className="text-soft">Privacy notice acknowledged</dt><dd>{String(row.privacy_version ?? 'Not recorded')}</dd></div><div className="flex justify-between gap-4"><dt className="text-soft">Last contact</dt><dd>{row.last_contact_at ? when(row.last_contact_at) : 'None yet'}</dd></div><div className="flex justify-between gap-4"><dt className="text-soft">Must be kept</dt><dd>{kept ? label(row.keep_reason) : 'No'}</dd></div></dl>
    {erased ? <p className="text-soft">Personal details were erased {when(row.erased_at)}. The reference and the part details stay.</p> : <>
      {!!data.holds.length && <ul className="mb-5 divide-y divide-line border-y border-line">{data.holds.map((h) => <HoldRow key={h.id} h={h} me={me} who={who} />)}</ul>}
      {kept ? <p className="mb-5 text-[15px] text-soft">{row.keep_reason === 'order' && !data.holds.length ? 'An accepted quotation was made from this request, so it is kept with the order.' : 'Release every hold before it can be erased.'}</p> : <div className="mb-5 grid gap-3">
        <p className="text-[15px]">Erasure needs {data.need} different shareholder{data.need === 1 ? '' : 's'} within {data.days} days. {data.approvals.length ? `Approved by ${data.approvals.map((a) => who(a.member_id)).join(', ')}.` : 'Nobody has approved yet.'}</p>
        {!mine && <ActionForm action={approveErasureAction.bind(null, id)} className="grid max-w-md gap-3"><Why ph="Asked to be forgotten" /><button className="btn btn-sec justify-self-start">Approve erasure</button></ActionForm>}
        {enough && <ActionForm action={eraseAction.bind(null, id)} className="grid gap-2"><p className="text-[15px] text-soft">This clears the name, email, phone, company, country, VIN, message, internal note, the stored files and their names, here, on the website record and in the change history. It cannot be undone. Details copied by hand into a customer or a quotation are not cleared: change those yourself.</p><button className="btn btn-pri justify-self-start">Erase personal details</button></ActionForm>}
      </div>}
      <details><summary className="cursor-pointer text-[15px] text-accent-text underline underline-offset-4">Keep this request (hold)</summary><ActionForm action={holdAction.bind(null, id)} className="mt-3 grid max-w-md gap-3"><label className="field">Reason<select id="hold-kind" name="kind" required defaultValue=""><option value="" disabled>Choose</option>{HOLD_KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label><Why name="note" ph="Warranty claim open" /><label className="field">Review by<input id="hold-review" name="review_by" type="date" required defaultValue={inMonths(3)} /></label><button className="btn btn-sec justify-self-start">Keep it</button></ActionForm></details></>}
    {!!data.log.length && <><h3 className="mt-6 text-[16px] font-semibold">Privacy log</h3><ol className="mt-2 grid gap-2 text-[15px]">{data.log.map((l, i) => <li key={i}><span className="text-soft">{when(l.at)}, {l.member_id ? who(l.member_id) : 'the system'}:</span> {label(l.action)}, {l.reason}</li>)}</ol></>}
  </Panel>;
}
