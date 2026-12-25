import { asMember } from '@/lib/auth';
import { label } from '@/lib/resources';
import { day, Panel, Status, when } from '../../parts';
import { ActionForm } from '../../ui';
import { uploadAction } from '../../actions';

/** What a plain form cannot show for an agreement: the worked-out dates, who prepared and signed it, and its documents. */
export async function AgreementPanel({ id, row, me, share, who }: { id: string; row: Record<string, unknown>; me: string; share: boolean; who: (x: unknown) => string }) {
  const files = await asMember((q) => q<{ id: string; name: string; size: number; created_at: string; created_by: string }>('select id, name, size, created_at, created_by from files where agreement_id=$1 and archived_at is null order by created_at', [id]));
  const st = String(row.status), auto = row.renewal === 'auto_renew', rolled = st === 'signed' && auto && !!row.ends && row.ends !== row.ends_on;
  const facts: [string, React.ReactNode][] = [
    ['Standing', row.standing ? <Status v={row.standing} /> : label(st)],
    ['Renewal', label(row.renewal)],
    ['Starts', row.starts_on ? day(row.starts_on) : 'Not set'],
    [auto ? 'Current period ends' : 'Ends', row.ends ? day(row.ends) : row.renewal === 'evergreen' ? 'No end date' : 'Not set'],
    ['Notice by', row.notice ? day(row.notice) : row.renewal === 'evergreen' && row.notice_days != null ? `${row.notice_days} days notice at any time` : 'No notice period set'],
    ['Prepared by', row.prepared_by ? who(row.prepared_by) : 'Not recorded'],
    ...(row.signed_by ? [['Signed off by', `${who(row.signed_by)}, ${when(row.signed_at)}`] as [string, string]] : []),
    ...(row.terminated_on ? [['Terminated', day(row.terminated_on)] as [string, string]] : []),
  ];
  const open = st === 'draft' || st === 'in_review';
  return <>
    <Panel t="At a glance"><dl className="grid gap-3">{facts.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-4"><dt className="text-soft">{k}</dt><dd className="break-words text-end">{v}</dd></div>)}</dl>
      {rolled && <p className="mt-4 text-[15px] text-soft">It renewed automatically. The first term ended {day(row.ends_on)}; the dates above are for the current period.</p>}
      {st === 'in_review' && row.prepared_by === me && <p className="mt-4 text-soft">You prepared this, so another shareholder signs it off.</p>}
      {st === 'signed' && share && <p className="mt-4 text-[15px] text-soft">Signed agreements cannot be edited. To end one, write the reason for ending, save it, then choose Terminate.</p>}</Panel>
    <Panel t="Documents">{!share ? <p className="text-soft">Documents are shown to shareholders only.</p> : <>
      {files.length ? <ul className="mb-4 divide-y divide-line">{files.map((f) => <li key={f.id} className="py-2"><a className="inline-flex min-h-11 items-center break-all text-accent-text underline underline-offset-4" href={`/dashboard/file/${f.id}`}>{f.name}</a><p className="text-[15px] text-soft">{Math.ceil(f.size / 1024)} KB, {who(f.created_by)}, {when(f.created_at)}</p></li>)}</ul> : <p className="mb-4 text-soft">No documents yet. Attach the signed copy before it is signed off.</p>}
      {st !== 'terminated' && <ActionForm action={uploadAction} className="grid gap-3"><input type="hidden" name="agreement_id" value={id} /><input type="hidden" name="folder" value="commercial" /><label className="field">Add a document<input id="agreement-file" name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp" className="!py-2.5" /><span className="font-normal text-soft">PDF, JPG, PNG or WebP, up to 10 MB.{open ? ' Whoever attaches a document before sign-off counts as preparing it.' : ' A document attached now stays on record.'}</span></label><button className="btn btn-sec !min-h-11">Upload</button></ActionForm>}</>}</Panel>
  </>;
}
