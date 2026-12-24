import Link from 'next/link';
import { notFound } from 'next/navigation';
import { asMember } from '@/lib/auth';
import { bySlug, label } from '@/lib/resources';
import { DUE } from '../data';
import { Head, Status } from '../../parts';
import { cell, colLabel, lookups } from './shared';
export default async function List({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ status?: string; owner?: string; q?: string }> }) {
  const r = bySlug((await params).resource); if (!r) notFound(); const sp = await searchParams; const status = r.statuses?.includes(sp.status ?? '') ? sp.status! : ''; const owner = r.slug === 'tasks' && /^[ABC]$/.test(sp.owner ?? '') ? sp.owner! : ''; const find = (sp.q ?? '').trim().slice(0, 80);
  const { rows, look, counts } = await asMember(async (q) => {
    const w = ['t.archived_at is null'], p: unknown[] = []; const add = (s: string, v: unknown) => { p.push(v); w.push(s.replace('?', `$${p.length}`)); }; if (status) add(`t.${r.status} = ?`, status); if (owner) add('? = any(t.owners)', owner); if (find) add(`t.${r.title} ilike '%' || ? || '%'`, find.replace(/[%_\\]/g, '\\$&'));
    return { rows: await q(`select t.*${r.slug === 'tasks' ? `, ${DUE}::text due` : ''} from public.${r.table} t where ${w.join(' and ')} order by ${r.order} limit 300`, p), look: await lookups(q, r), counts: r.status ? await q<{ s: string; n: number }>(`select ${r.status} s, count(*)::int n from public.${r.table} where archived_at is null group by 1`) : [] };
  });
  const link = (s: string, o = owner) => `?${new URLSearchParams({ ...(s && { status: s }), ...(o && { owner: o }), ...(find && { q: find }) })}`; const chip = (on: boolean) => `inline-flex min-h-10 items-center whitespace-nowrap rounded-[3px] border px-3 text-[15px] ${on ? 'border-ink bg-ink text-bg' : 'border-line text-soft hover:text-ink'}`;
  return <><Head t={r.name} p={r.about}>{!r.noCreate && <Link href={`/dashboard/${r.slug}/new`} className="btn btn-pri">Add {r.one}</Link>}</Head>
    {r.statuses && <nav aria-label="Filter by status" className="mb-3 flex flex-wrap gap-2"><Link href={link('')} className={chip(!status)}>All</Link>{r.statuses.filter((s) => counts.some((c) => c.s === s)).map((s) => <Link key={s} href={link(s)} className={chip(s === status)}>{label(s)} {counts.find((c) => c.s === s)!.n}</Link>)}</nav>}
    {r.slug === 'tasks' && <nav aria-label="Filter by owner" className="mb-3 flex flex-wrap gap-2"><Link href={link(status, '')} className={chip(!owner)}>Everyone</Link>{look.seats.map((s) => <Link key={s.v} href={link(status, s.v)} className={chip(owner === s.v)}>{s.l}</Link>)}</nav>}
    <form className="mb-6 flex max-w-md gap-2"><label className="sr-only" htmlFor="q">Find</label><input id="q" name="q" defaultValue={find} placeholder={`Find a ${r.one}`} className="min-h-11 w-full rounded-[3px] border border-line-strong bg-bg px-3 text-[16px]" />{status && <input type="hidden" name="status" value={status} />}{owner && <input type="hidden" name="owner" value={owner} />}<button className="btn btn-sec !min-h-11 !px-4">Find</button></form>
    {rows.length ? <div className="overflow-x-auto"><table className="tbl"><thead><tr><th scope="col">{r.fields.find((f) => f.k === r.title)?.l ?? r.one}</th>{r.cols.map((c) => <th key={c} scope="col">{colLabel(r, c)}</th>)}{r.status && <th scope="col">Status</th>}</tr></thead>
      <tbody>{rows.map((x) => <tr key={String(x.id)}><td className="min-w-56 font-semibold"><Link href={`/dashboard/${r.slug}/${x.id}`} className="hover:text-accent-text hover:underline hover:underline-offset-4">{String(x[r.title] ?? label(r.one))}</Link></td>{r.cols.map((c) => { const v = cell(r, x, c, look); return <td key={c} data-l={v ? colLabel(r, c) : undefined} className={`tabular-nums ${/due|date|_on|_at|expires|amount|price|cost|fee|value/.test(c) ? 'md:whitespace-nowrap' : ''}`}>{v}</td>; })}{r.status && <td><Status v={x[r.status]} /></td>}</tr>)}</tbody></table></div> : <p className="rounded-[4px] border border-dashed border-line-strong p-8 text-soft">{status || owner || find ? 'Nothing matches this filter.' : r.empty}</p>}</>;
}
