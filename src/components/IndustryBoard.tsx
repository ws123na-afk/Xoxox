'use client';
import Link from 'next/link';
import { useState } from 'react';
import { industries } from '@/content/site';
import { photos, serviceBySlug } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';

/** Six industries as large rows. On wide screens the panel beside them shows the goods or drawing for the row under the pointer or keyboard. */
export function IndustryBoard({ locale }: { locale: Locale }) {
  const [on, set] = useState(0); const lead = serviceBySlug(industries[on].s[0])!;
  return <div className="grid gap-x-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
    <ul className="border-t border-line-strong">{industries.map((x, i) => <li key={x.t.en} onPointerEnter={() => set(i)} onFocus={() => set(i)} className="border-b border-line py-7">
      <h2 className={`text-2xl transition-colors duration-300 lg:text-4xl ${i === on ? 'lg:text-accent-text' : ''}`}>{tr(x.t, locale)}</h2><p className="mt-2 max-w-[52ch] text-lg text-soft">{tr(x.p, locale)}</p>
      <ul className="mt-2 flex flex-wrap gap-x-7">{x.s.map((k) => <li key={k}><Link className="inline-flex min-h-11 items-center font-semibold underline decoration-line-strong underline-offset-4 hover:text-accent-text" href={`/${locale}/services/${k}`}>{tr(serviceBySlug(k)!.t, locale)}</Link></li>)}</ul></li>)}</ul>
    <div aria-hidden className="hidden lg:block"><div key={on} className="night redraw sticky top-28 flex h-[min(680px,calc(100svh-140px))] flex-col overflow-hidden rounded-2xl p-10">
      {photos[lead.slug] ? <div className="board-photo" style={{ backgroundImage: `url(/${photos[lead.slug]}.webp)` }} /> : <div className="board-art grid min-h-0 flex-1 place-items-center"><FigureArt id={lead.figure} className="h-full max-h-[380px]" /></div>}
      <p className="mt-6 text-xl font-medium">{tr(lead.lead, locale)}</p></div></div></div>;
}
