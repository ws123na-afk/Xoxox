import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { ui } from '@/content/site';
import { divisions, services } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';

/** Every division as a card, with the licensed activities under it. */
export function DivisionIndex({ locale }: { locale: Locale }) {
  return <ul className="directory grid gap-4 md:grid-cols-2">{divisions.map((d, i) => <li key={d.id} className={`flex flex-col rounded-3xl bg-surface p-6 md:p-8 ${i === 0 ? 'md:col-span-2 lg:grid lg:grid-cols-2 lg:gap-16' : i === 5 ? 'md:col-span-2 lg:grid lg:grid-cols-2 lg:gap-16' : ''}`}>
    <div><h3 className="text-2xl lg:text-3xl"><Link className="inline-flex items-center gap-2 transition-colors hover:text-accent-text" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}<ArrowUpRight size={24} weight="bold" className="rtl:-scale-x-100" aria-hidden /></Link></h3><p className="mt-2 max-w-[48ch] text-soft">{tr(d.p, locale)}</p></div>
    <ul className={`grid gap-2 self-stretch ${i === 0 || i === 5 ? 'mt-8 lg:mt-0' : 'mt-auto pt-8'}`}>{services.filter((s) => s.division === d.id).map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`} className="flex min-h-12 items-center justify-between gap-4 rounded-xl bg-bg px-4 py-3 transition-colors hover:bg-raised"><span className="font-semibold">{tr(s.t, locale)}</span><span className={`shrink-0 text-sm font-medium ${s.open ? 'text-good' : 'text-warn'}`}>{tr(s.open ? ui.now : ui.later, locale)}</span></Link></li>)}</ul>
  </li>)}</ul>;
}
