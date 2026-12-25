import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asMember } from '@/lib/auth';
import { label } from '@/lib/resources';
import { versions } from '@/content/legal';
import { day, Head, Panel, when } from '../../parts';
import { ActionForm } from '../../ui';
import { confirmSettingAction, proposeSettingAction } from '../privacy-actions';
import { HoldRow, type Hold } from '../privacy';

type Setting = { key: string; value: number | null; unit: string; note: string; proposed_value: number | null; proposed_clear: boolean; proposed_by: string | null; updated_at: string | null };
const NAME: Record<string, string> = { request_without_order: 'Review requests without an order after', erase_approvals: 'Approvals needed to erase', erase_approval_days: 'Approvals count for' };

/** The owners' privacy page: what needs a decision now, and the records that show how personal data is handled. */
export default async function Privacy() {
  const x = await asMember(async (q, m) => m.role !== 'shareholder' ? null : ({ m,
    names: new Map((await q<{ id: string; display_name: string }>('select id, display_name from members')).map((r) => [r.id, r.display_name])),
    due: await q<{ id: string; reference: string; last_contact_at: string; status: string }>('select id, reference, last_contact_at::text last_contact_at, status from requests_due_for_review order by last_contact_at limit 100'),
    holds: await q<Hold & { enquiry_id: string; reference: string }>('select id, enquiry_id, reference, kind, note, review_by::text review_by, created_by, release_asked_by, release_reason, review_due from holds_open order by review_due desc, review_by'),
    erased: await q<{ id: string; reference: string; erased_at: string }>('select id, reference, erased_at::text erased_at from enquiries where erased_at is not null order by erased_at desc limit 20'),
    settings: await q<Setting>('select key, value, unit, note, proposed_value, proposed_clear, proposed_by, updated_at::text updated_at from privacy_settings order by key') }));
  if (!x) notFound(); const who = (v: unknown) => x.names.get(String(v)) ?? 'the system'; const dueHolds = x.holds.filter((h) => h.review_due).length;
  return <><Head t="Privacy" p="Website requests that need a decision, holds, erasures, the privacy settings and the legal document versions. Nothing here deletes anything on its own." />
    <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <Panel t={`Due for review (${x.due.length})`}><p className="mb-4 text-[15px] text-soft">Closed or spam requests past the review period, not held and not erased. Open each one, then keep it or approve its erasure.</p>{x.due.length ? <ul className="divide-y divide-line">{x.due.map((r) => <li key={r.id}><Link href={`/dashboard/enquiries/${r.id}`} className="flex flex-wrap justify-between gap-2 py-2.5 hover:text-accent-text"><span>{r.reference}</span><span className="text-soft">{label(r.status)}, last contact {day(r.last_contact_at)}</span></Link></li>)}</ul> : <p className="text-soft">Nothing is due.</p>}</Panel>
      <Panel t={`Holds (${x.holds.length}${dueHolds ? `, ${dueHolds} due for review` : ''})`}>{x.holds.length ? <ul className="divide-y divide-line">{x.holds.map((h) => <li key={h.id}><Link className="text-accent-text underline underline-offset-4" href={`/dashboard/enquiries/${h.enquiry_id}`}>{h.reference}</Link><ul><HoldRow h={h} me={x.m.id} who={who} /></ul></li>)}</ul> : <p className="text-soft">No request is held.</p>}</Panel>
      <Panel t="Erased requests"><p className="mb-4 text-[15px] text-soft">Personal details cleared in the dashboard. The reference and part details stay.</p>{x.erased.length ? <ul className="divide-y divide-line">{x.erased.map((r) => <li key={r.id}><Link href={`/dashboard/enquiries/${r.id}`} className="flex flex-wrap justify-between gap-2 py-2.5 hover:text-accent-text"><span>{r.reference}</span><span className="text-soft">{when(r.erased_at)}</span></Link></li>)}</ul> : <p className="text-soft">None yet.</p>}</Panel>
      <Panel t="Privacy settings"><p className="mb-4 text-[15px] text-soft">One shareholder proposes a change and a different one confirms it. Every change is in the activity history.</p><ul className="grid gap-5">{x.settings.map((s) => <li key={s.key} className="grid gap-2 border-t border-line pt-4 first:border-0 first:pt-0"><p><span className="font-semibold">{NAME[s.key] ?? s.key}</span>: {s.value === null ? 'not set' : `${s.value} ${s.unit}`}<span className="block text-[15px] text-soft">{s.note}</span></p>
        {s.proposed_by ? s.proposed_by === x.m.id ? <p className="text-[15px] text-soft">You proposed {s.proposed_clear ? 'removing it' : `${s.proposed_value} ${s.unit}`}. A second shareholder confirms it.</p> : <div className="flex flex-wrap items-center gap-3"><p className="text-[15px]">{who(s.proposed_by)} proposed {s.proposed_clear ? 'removing it' : `${s.proposed_value} ${s.unit}`}.</p><ActionForm action={confirmSettingAction.bind(null, s.key)}><button className="btn btn-sec !min-h-11">Confirm</button></ActionForm></div>
          : <ActionForm action={proposeSettingAction.bind(null, s.key)} className="flex flex-wrap items-end gap-3"><label className="field">New value ({s.unit})<input id={`set-${s.key}`} name="value" inputMode="numeric" className="!w-32" placeholder={s.value === null ? '' : String(s.value)} /></label><button className="btn btn-sec !min-h-11">Propose</button></ActionForm>}</li>)}</ul></Panel>
      <Panel t="Legal document versions"><ol className="grid gap-3 text-[15px]">{[...versions].reverse().map((v) => <li key={v.id}><p className="font-semibold">{v.id}, {day(v.date)}</p><p className="text-soft">{v.change}</p><p className="text-soft">{v.approvedBy ? `Approved by ${v.approvedBy}${v.effective ? `, in force from ${day(v.effective)}` : ''}` : v.reviewedBy ? `Reviewed by ${v.reviewedBy}, not approved` : 'Not reviewed or approved'}</p></li>)}</ol></Panel>
      <Panel t="Processor agreements, privacy requests and incidents"><p className="text-soft">These are kept with the website records on Cloudflare. They appear here once the dashboard is connected to them.</p></Panel>
    </div></>;
}
