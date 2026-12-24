import Link from 'next/link';
import { asMember } from '@/lib/auth';
import { resources } from '@/lib/resources';
import { Wordmark } from '@/components/Mark';
import { Nav } from '../ui';
import { signOutAction } from '../actions';
export const dynamic = 'force-dynamic';
export default async function Layout({ children }: { children: React.ReactNode }) {
  const { m, n } = await asMember(async (q, m) => ({ m, n: (await q<{ e: number; d: number; l: number; t: number }>("select (select count(*)::int from enquiries where status='new' and archived_at is null) e, (select count(*)::int from decisions d where status='open' and not exists (select 1 from votes v where v.decision_id=d.id and v.member_id=$1) and not (rule='one_other' and created_by=$1)) d, (select count(*)::int from ledger where status='submitted' and archived_at is null and created_by is distinct from $1) l, (select count(*)::int from tasks where status='review' and submitted_by is distinct from $1) t", [m.id]))[0] }));
  const of = (g: string) => resources.filter((r) => r.group === g).map((r) => ({ h: `/dashboard/${r.slug}`, l: r.name }));
  const groups = [{ g: 'Company today', items: [{ h: '/dashboard', l: 'Overview' }, { h: '/dashboard/calendar', l: 'Calendar' }, { h: '/dashboard/report', l: 'Management report' }] }, { g: 'Work', items: of('Work') }, { g: 'Customers', items: of('Customers') }, { g: 'Supply', items: of('Supply') }, { g: 'Money', items: [{ h: '/dashboard/finance', l: 'Profit and loss' }, ...of('Money')] }, { g: 'Company', items: [...of('Company'), { h: '/dashboard/documents', l: 'Documents' }, { h: '/dashboard/activity', l: 'Activity history' }, { h: '/dashboard/settings', l: 'People and settings' }] }];
  return <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)]"><aside className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface p-4 print:hidden lg:sticky lg:top-0 lg:block lg:h-svh lg:overflow-y-auto lg:border-b-0 lg:border-e"><Link href="/dashboard" aria-label="Dashboard overview" className="block lg:px-3 lg:py-2"><Wordmark /></Link><Nav groups={groups} badge={{ '/dashboard/enquiries': n.e, '/dashboard/decisions': n.d, '/dashboard/ledger': n.l, '/dashboard/tasks': n.t }} />
    <form action={signOutAction} className="flex w-full items-center justify-between gap-2 border-t border-line pt-3 text-[15px] lg:px-3"><span>{m.display_name}</span><button className="min-h-11 text-soft underline underline-offset-4 hover:text-ink">Sign out</button></form></aside>
    <main className="min-w-0 p-4 py-8 md:p-10">{children}</main></div>;
}
