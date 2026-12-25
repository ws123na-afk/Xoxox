import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import type { CSSProperties } from 'react';
import map from '@/content/world-map.json';
import { home } from '@/content/site';
import { T, tr, type Locale } from '@/lib/i18n';
import { Scrub } from './Scrub';

const uae = T('United Arab Emirates', 'الإمارات العربية المتحدة');
/** The world with its borders and some country names, and lines leaving the UAE as the visitor scrolls. The names are geography, not offices, and the words beside the map say so: we take enquiries from any country. The picture is decorative for screen readers. */
export function WorldMap({ locale }: { locale: Locale }) {
  return <section className="night world bg-bg text-ink"><Scrub end={0.05} className="world-in">
    <div className="shell world-words"><h2 className="big">{tr(home.mapH, locale)}</h2><div><p className="max-w-[52ch] text-lg text-soft">{tr(home.mapP, locale)}</p>
      <Link className="world-link" href={`/${locale}/quote?kind=general`}>{tr(home.mapCta, locale)}<ArrowRight size={20} className="rtl:-scale-x-100" aria-hidden /></Link></div></div>
    <div className="world-pic" aria-hidden><svg viewBox={`0 0 ${map.w} ${map.h}`} fill="none">
      <image className="world-land" href="/world.svg" width={map.w} height={map.h} />
      {map.ways.map((w, i) => <g key={w.d} style={{ '--i': i } as CSSProperties}><path className="world-way" d={w.d} pathLength={1} /><path className="world-tip" d="M-9-9 0 0-9 9" transform={`translate(${w.x} ${w.y}) rotate(${w.a})`} /></g>)}
      {map.names.map((n) => <text key={n.en} className={`world-name ${n.s ? '' : 'world-wide'}`} x={n.x} y={n.y}>{n[locale]}</text>)}
      <text className="world-name world-uae" x={map.home[0] - 45} y={map.home[1] + 50}>{tr(uae, locale)}</text>
      <path className="world-ring" d="M0-26 26 0 0 26-26 0z" transform={`translate(${map.home.join(' ')})`} /><path className="world-home" d="M0-11 11 0 0 11-11 0z" transform={`translate(${map.home.join(' ')})`} />
    </svg></div></Scrub></section>;
}
