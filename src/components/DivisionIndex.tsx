import Link from 'next/link';
import { ui } from '@/content/site';
import { divisions, services } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';

/** Every division with the licensed activities under it, as one readable index. */
export function DivisionIndex({ locale }: { locale: Locale }) {
  return <ul className="border-t-2 border-ink">{divisions.map((d) => <li key={d.id} className="grid gap-x-12 gap-y-4 border-b border-line-strong py-7 md:grid-cols-[1fr_1.35fr] md:py-9">
    <div><h3 className="text-[clamp(24px,2.3vw,32px)]"><Link className="hover:text-accent-text hover:underline hover:decoration-2 hover:underline-offset-6" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}</Link></h3><p className="mt-2 max-w-[44ch] text-soft">{tr(d.p, locale)}</p></div>
    <ul className="self-start">{services.filter((s) => s.division === d.id).map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`} className="flex min-h-12 items-baseline justify-between gap-5 border-b border-line py-3 hover:bg-surface"><span className="text-[18px] font-medium">{tr(s.t, locale)}</span><span className={`shrink-0 text-[15px] ${s.open ? 'text-good' : 'text-warn'}`}>{tr(s.open ? ui.now : ui.later, locale)}</span></Link></li>)}</ul>
  </li>)}</ul>;
}
