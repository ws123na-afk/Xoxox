import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { ui } from '@/content/site';
import { groups, inGroup, photos, services, type Service } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';

export function ActivityRow({ locale, s }: { locale: Locale; s: Service }) {
  return <li className="border-b border-line last:border-0"><Link href={`/${locale}/services/${s.slug}`} className={`act-row grid ${photos[s.slug] ? 'grid-cols-[104px_1fr] md:grid-cols-[240px_1fr_24px]' : 'grid-cols-[64px_1fr] md:grid-cols-[112px_1fr_24px]'} items-start gap-x-4 py-6 md:gap-x-8`}>
      {photos[s.slug] ? <span aria-hidden className="row-photo"><span style={{ backgroundImage: `url(/${photos[s.slug]}.webp)` }} /></span> : <FigureArt id={s.figure} className="fig-md w-full" />}
      <span><span className="act-name block text-xl font-semibold leading-snug tracking-tight md:text-2xl">{tr(s.t, locale)}</span><span className="mt-2 block max-w-[60ch] text-lg">{tr(s.lead, locale)}</span>
        <span className="mt-2 hidden max-w-[64ch] text-soft md:block">{s.does.slice(0, 3).map((x) => <span key={x.en} className="block">{tr(x, locale)}</span>)}</span>{!s.open && <span className="mt-2 block text-sm font-medium text-warn">{tr(ui.later, locale)}</span>}</span>
      <ArrowRight size={24} className="act-arrow mt-1 hidden text-accent-text rtl:-scale-x-100 md:block" aria-hidden />
    </Link></li>;
}
/** Name, promise and examples for each activity, one band per licence group. */
export function ActivityBands({ locale }: { locale: Locale }) {
  return <div>{groups.map((g) => <section key={g.id} id={g.id} className=" border-t border-line-strong py-10 md:py-16 lg:grid lg:grid-cols-[1fr_2.2fr] lg:gap-16">
    <div><div className="lg:sticky lg:top-28"><h2 className="big">{tr(g.t, locale)}</h2><p className="mt-3 max-w-[30ch] text-lg text-soft">{tr(g.p, locale)}</p></div></div>
    <ul className="mt-6 lg:-mt-6">{inGroup(g.id).map((s) => <ActivityRow key={s.slug} locale={locale} s={s} />)}</ul></section>)}</div>;
}
/** Plain ruled links to the neighbours of a page: same licence group first, otherwise same division. */
export function Siblings({ locale, of: s }: { locale: Locale; of: Service }) {
  const list = (s.group ? inGroup(s.group) : services.filter((x) => x.division === s.division)).filter((x) => x.slug !== s.slug); const more = list.length ? list : inGroup('trade');
  return <ul className="border-t border-line-strong">{more.map((x) => <li key={x.slug} className="border-b border-line"><Link href={`/${locale}/services/${x.slug}`} className="act-row grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-8 py-4 md:grid-cols-[1fr_1.6fr_auto]"><span className="act-name text-xl font-semibold tracking-tight">{tr(x.t, locale)}</span><span className="hidden text-soft md:block">{tr(x.lead, locale)}</span><ArrowRight size={20} className="act-arrow text-accent-text rtl:-scale-x-100" aria-hidden /></Link></li>)}</ul>;
}
