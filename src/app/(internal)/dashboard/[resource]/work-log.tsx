import { day, Panel, when } from '../../parts';
import { ActionForm, StatusButtons } from '../../ui';
import { statusAction } from '../../actions';
import { workLogReturnAction } from './work-log-actions';

type Rec = Record<string, unknown>;
/** Review panel for one work log: the author submits, a shareholder who did not write it marks it reviewed or returns it with a note. */
export function WorkLogPanel({ id, row, me, share, who }: { id: string; row: Rec; me: string; share: boolean; who: (x: unknown) => string }) {
  const st = String(row.status); const author = row.member_id === me; const reviewer = share && !author;
  const status = statusAction.bind(null, 'work-log', id); const back = workLogReturnAction.bind(null, id);
  const note = row.review_note ? <div className="mb-4 border-s-2 border-line-strong ps-3"><p className="text-[15px] text-soft">{st === 'reviewed' ? 'Last note' : 'Returned'}{row.reviewed_by ? ` by ${who(row.reviewed_by)}` : ''}{row.reviewed_at ? `, ${when(row.reviewed_at)}` : ''}</p><p className="whitespace-pre-wrap break-words">{String(row.review_note)}</p></div> : null;
  const returnForm = (l: string) => <ActionForm action={back} className="mt-4 grid gap-3"><label className="field">What needs to change<textarea id="review_note" name="review_note" required className="!min-h-20" /></label><button className="btn btn-sec justify-self-start !min-h-11 !px-4 !text-[15px]">{l}</button></ActionForm>;
  return <div id="status" className="scroll-mt-6"><Panel t="Review">
    {st !== 'reviewed' && note}
    {author && (st === 'draft' || st === 'returned') && <><p className="mb-4 text-soft">{st === 'returned' ? 'Make the changes asked for, save, then submit it again.' : `Save your log for ${day(row.log_date)}, then submit it for review.`}</p><StatusButtons action={status} options={[{ v: 'submitted', l: 'Submit for review', primary: true }]} /></>}
    {author && st === 'submitted' && <><p className="mb-4 text-soft">Submitted. A shareholder who did not write it reviews it. You can still edit it until then.</p><StatusButtons action={status} options={[{ v: 'draft', l: 'Take back to draft' }]} /></>}
    {reviewer && st === 'submitted' && <><StatusButtons action={status} options={[{ v: 'reviewed', l: 'Mark reviewed', primary: true }]} />{returnForm('Return with note')}</>}
    {st === 'reviewed' && <><p className="text-soft">Reviewed{row.reviewed_by ? ` by ${who(row.reviewed_by)}` : ''}{row.reviewed_at ? `, ${when(row.reviewed_at)}` : ''}. It is locked and cannot be edited.</p>{note && <div className="mt-4">{note}</div>}{reviewer ? returnForm('Return to unlock it') : <p className="mt-3 text-[15px] text-soft">If something is wrong, ask a shareholder to return it.</p>}</>}
    {!author && (st === 'draft' || st === 'returned') && <p className="text-soft">{st === 'draft' ? 'Not submitted yet.' : 'Returned to the author for changes.'}</p>}
  </Panel></div>;
}
