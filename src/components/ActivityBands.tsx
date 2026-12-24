import { Fragment } from 'react';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { ui } from '@/content/site';
import { areaOf, areas, inArea, photos, type Service } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';
import { Scrub } from './Scrub';

export function ActivityRow({ locale, s }: { locale: Locale; s: Service }) {
  return <li className="border-b border-line last:border-0"><Link href={`/${locale}/services/${s.slug}`} className={`act-row grid ${photos[s.slug] ? 'grid-cols-[104px_1fr] md:grid-cols-[240px_1fr_24px]' : 'grid-cols-[64px_1fr] md:grid-cols-[112px_1fr_24px]'} items-start gap-x-4 py-6 md:gap-x-8`}>
      {photos[s.slug] ? <span aria-hidden className="row-photo"><span style={{ backgroundImage: `url(/${photos[s.slug]}.webp)` }} /></span> : <FigureArt id={s.figure} className="fig-md w-full" />}
      <span><span className="act-name block text-xl font-semibold leading-snug tracking-tight md:text-2xl">{tr(s.t, locale)}</span><span className="mt-2 block max-w-[60ch] text-lg">{tr(s.lead, locale)}</span>
        <span className="mt-2 hidden max-w-[64ch] text-soft md:block">{s.does.slice(0, 3).map((x) => <span key={x.en} className="block">{tr(x, locale)}</span>)}</span>{!s.open && <span className="mt-2 block text-sm font-medium text-accent-text">{tr(ui.later, locale)}</span>}</span>
      <ArrowRight size={24} className="act-arrow mt-1 hidden text-accent-text rtl:-scale-x-100 md:block" aria-hidden />
    </Link></li>;
}
/** One full panel for each area. On a wide screen a panel holds still while the next one opens over it from the point of an arrow. */
export function ActivityBands({ locale }: { locale: Locale }) {
  return <div className="chapters">{areas.map((g) => <Fragment key={g.id}><span id={g.id} className="chapter-at" /><Scrub end={0.1} className="chapter night" data-id={g.id}>
    <div className="chapter-in"><div className="chapter-pic" aria-hidden>{g.photo ? <i style={{ backgroundImage: `url(/${g.photo}.webp)` }} /> : <svg viewBox="7 6 106 108" fill="none" strokeWidth="20"><polyline points="15.43,18 47.43,60 15.43,102" /><polyline points="104.57,18 72.57,60 104.57,102" /></svg>}</div>
      <div className="chapter-words"><h2 className="big">{tr(g.t, locale)}</h2><p>{tr(g.p, locale)}</p>
        <ul data-many={inArea(g.id).length > 3 || undefined}>{inArea(g.id).map((s) => <li key={s.slug}><Link href={`/${locale}/services/${s.slug}`}><span>{tr(s.t, locale)}{!s.open && <small>{tr(ui.later, locale)}</small>}</span><ArrowRight size={22} className="rtl:-scale-x-100" aria-hidden /></Link></li>)}</ul></div></div></Scrub></Fragment>)}</div>;
}
/** Plain ruled links to the neighbours of a page: same area, or parts when the area has nothing open. */
export function Siblings({ locale, of: s }: { locale: Locale; of: Service }) {
  const list = inArea(areaOf(s.slug).id).filter((x) => x.slug !== s.slug); const more = list.some((x) => x.open) ? list : [...list, ...inArea('parts')];
  return <ul className="border-t border-line-strong">{more.map((x) => <li key={x.slug} className="border-b border-line"><Link href={`/${locale}/services/${x.slug}`} className="act-row grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-8 py-4 md:grid-cols-[1fr_1.6fr_auto]"><span className="act-name text-xl font-semibold tracking-tight">{tr(x.t, locale)}</span><span className="hidden text-soft md:block">{tr(x.lead, locale)}</span><ArrowRight size={20} className="act-arrow text-accent-text rtl:-scale-x-100" aria-hidden /></Link></li>)}</ul>;
}
