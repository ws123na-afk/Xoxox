import Link from 'next/link';
import { ui } from '@/content/site';
import { divisions, services } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';

/** Every division as one ruled row, with its activities as links. Only a line that is not open yet carries a status. */
export function DivisionIndex({ locale }: { locale: Locale }) {
  return <ul className="border-t border-line-strong">{divisions.map((d) => <li key={d.id} className="grid gap-x-16 gap-y-4 border-b border-line py-8 md:py-10 lg:grid-cols-[1.1fr_1.4fr]">
    <h3 className="text-2xl lg:text-4xl"><Link className="inline-flex min-h-11 items-center transition-colors hover:text-accent-text" href={`/${locale}/divisions/${d.id}`}>{tr(d.name, locale)}</Link></h3>
    <div><p className="max-w-[52ch] text-lg text-soft">{tr(d.p, locale)}</p><ul className="mt-3 flex flex-wrap gap-x-7">{services.filter((s) => s.division === d.id).map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`} className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-line-strong underline-offset-4 hover:text-accent-text">{tr(s.t, locale)}{!s.open && <span className="text-sm font-medium text-warn">({tr(ui.later, locale)})</span>}</Link></li>)}</ul></div>
  </li>)}</ul>;
}
