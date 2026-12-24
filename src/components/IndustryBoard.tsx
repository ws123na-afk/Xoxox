'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { industries } from '@/content/site';
import { photos, serviceBySlug } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';

/** Which part of the photograph each industry shows, so three of them can share one without looking the same. */
const crop = [['88%', 1], ['88%', 1], ['62%', 1.7], ['100%', 1.35], ['70%', 1.5], ['50%', 1]] as const;
/** Six industries as large rows. The row you are reading decides the picture beside it; on a phone every row carries its own. */
export function IndustryBoard({ locale }: { locale: Locale }) {
  const [on, set] = useState(0), [was, setWas] = useState(-1); const list = useRef<HTMLUListElement>(null);
  const show = (i: number) => { if (i !== on) { setWas(on); set(i); } }; const latest = useRef(show); useEffect(() => { latest.current = show; });
  useEffect(() => { const io = new IntersectionObserver((all) => all.forEach((e) => e.isIntersecting && latest.current(Number((e.target as HTMLElement).dataset.i))), { rootMargin: '-45% 0px -54% 0px' }); list.current?.querySelectorAll('[data-i]').forEach((n) => io.observe(n)); return () => io.disconnect(); }, []);
  const Pic = ({ i }: { i: number }) => { const lead = serviceBySlug(industries[i].s[0])!; return photos[lead.slug] ? <i style={{ backgroundImage: `url(/${photos[lead.slug]}.webp)`, '--at': crop[i][0], '--zoom': crop[i][1] } as CSSProperties} /> : <FigureArt id={lead.figure} className="ind-art" />; };
  return <div className="grid gap-x-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
    <ul ref={list} className="border-t border-line-strong">{industries.map((x, i) => <li key={x.t.en} data-i={i} onFocus={() => show(i)} className="border-b border-line py-7 lg:py-12"><div aria-hidden className="ind-pic night lg:hidden"><Pic i={i} /></div>
      <h2 className={`text-2xl transition-colors duration-300 lg:text-4xl ${i === on ? 'lg:text-accent-text' : ''}`}>{tr(x.t, locale)}</h2><p className="mt-2 max-w-[52ch] text-lg text-soft">{tr(x.p, locale)}</p>
      <ul className="mt-2 flex flex-wrap gap-x-7">{x.s.map((k) => <li key={k}><Link className="inline-flex min-h-11 items-center font-semibold underline decoration-line-strong underline-offset-4 hover:text-accent-text" href={`/${locale}/services/${k}`}>{tr(serviceBySlug(k)!.t, locale)}</Link></li>)}</ul></li>)}</ul>
    <div aria-hidden className="hidden lg:block"><div className="ind-stage">{industries.map((x, i) => <div key={x.t.en} className="night" data-on={i === on || undefined} data-was={i === was || undefined}><Pic i={i} /><p>{tr(x.t, locale)}</p></div>)}</div></div></div>;
}
