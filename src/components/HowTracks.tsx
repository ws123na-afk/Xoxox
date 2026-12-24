'use client';
import { useState } from 'react';
import { landing as L } from '@/content/landing';
import { tr, type Locale } from '@/lib/i18n';

/** Goods and project work run differently, so each gets its own three steps. */
export function HowTracks({ locale }: { locale: Locale }) {
  const [on, set] = useState(0); const tracks = [{ t: L.howGoods, s: L.how }, { t: L.howWork, s: L.howService }];
  return <><div className="flex flex-wrap items-end justify-between gap-6"><h2 className="big">{tr(L.howH, locale)}</h2>
    <div role="group" aria-label={tr(L.howH, locale)} className="flex rounded-xl bg-surface p-1">{tracks.map((x, i) => <button key={x.t.en} type="button" aria-pressed={i === on} onClick={() => set(i)} className={`min-h-11 rounded px-4 text-base transition-colors ${i === on ? 'bg-accent-fill font-semibold text-white' : 'text-soft hover:text-ink'}`}>{tr(x.t, locale)}</button>)}</div></div>
    <ol aria-live="polite" className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-3">{tracks[on].s.map((s, i) => <li key={s.t.en} className="border-t-2 border-ink pt-6"><span aria-hidden className="text-4xl font-semibold tracking-tight text-accent-text tabular-nums">{i + 1}</span><h3 className="mid mt-6">{tr(s.t, locale)}</h3><p className="mt-2 max-w-[38ch] text-lg text-soft">{tr(s.p, locale)}</p></li>)}</ol></>;
}
