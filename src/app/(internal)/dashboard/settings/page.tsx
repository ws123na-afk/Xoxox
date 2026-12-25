import { asMember } from '@/lib/auth';
import { Head, Panel } from '../../parts';
import { ActionForm } from '../../ui';
import { settingsAction } from '../../actions';
import { settings } from '../data';
import { Recovery, recoveryData } from './recovery';
import { TaxSettings } from '../sales';
export default async function Settings() {
  const x = await asMember(async (q, m) => ({ m, rec: m.role === 'shareholder' ? await recoveryData(q) : null, s: await settings(q), p: await q<{ seat: string; display_name: string; scope: string; backup_seat: string }>('select * from members where seat is not null order by seat') }));
  return <><Head t="People and settings" p="Who holds each seat, and the limits the approval rules use."><a href="/dashboard/password" className="btn btn-sec">Change my password</a></Head><div className="grid gap-6 xl:grid-cols-2 xl:items-start"><Panel t="Who is responsible for what"><ul className="divide-y divide-line">{x.p.map((m) => <li key={m.seat} className="py-4"><h3 className="text-[18px]">{m.display_name}</h3><p className="mt-1 text-soft">{m.scope}</p><p className="mt-1 text-[15px] text-soft">Backup: {x.p.find((b) => b.seat === m.backup_seat)?.display_name}</p></li>)}</ul></Panel>
    <Panel t="Company settings"><ActionForm action={settingsAction} className="grid gap-5"><label className="field">Launch date (day 1 of the 90-day plan)<input id="launch" name="launch_date" type="date" defaultValue={x.s.launch_date ?? ''} /></label><label className="field">Spending limit that needs all three (AED)<input id="limit" name="spend_threshold" inputMode="decimal" defaultValue={x.s.spend_threshold ?? ''} /><span className="font-normal text-soft">Applies to expenses and purchase orders. Until it is set, any expense needs one other shareholder. You can lower it here. Raising it needs a decision by all three.</span></label><button className="btn btn-pri justify-self-start">Save</button></ActionForm></Panel>
    <TaxSettings />
    <Panel t="Approval rules in force" className="xl:col-span-2"><ul className="grid gap-2 text-soft"><li>Budget, capital, shares, borrowing, new countries, major contracts, inventory, hiring and large spend need all three. One rejection stops it.</li><li>Payments, expenses, contributions, purchase orders and suppliers need a second person. The person who prepared it can never approve it.</li><li>A task is completed only with evidence, after the tasks it waits for, and verified by someone else.</li></ul><p className="mt-4">If your signed agreement says otherwise, ask your developer to change these rules to match it.</p></Panel>{x.rec && <Recovery me={x.m.id} data={x.rec} />}</div></>;
}
