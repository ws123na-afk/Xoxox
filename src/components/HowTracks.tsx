'use client';
import { useRef, useState, type ReactNode } from 'react';
import { landing as L } from '@/content/landing';
import { grades } from '@/content/parts';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';
import { useMedia, useReduced } from './hooks';
import { Scrub } from './Scrub';
import { DataPlate } from './WhereNumber';

const Whole = () => <svg aria-hidden viewBox="7 6 106 108" fill="none" strokeWidth="20" className="how-logo"><polyline points="15.43,18 47.43,60 15.43,102" /><polyline points="104.57,18 72.57,60 104.57,102" /></svg>;
/** Goods and project work run differently, so each gets its own three steps. On a wide screen the picture changes as you scroll through them; elsewhere each step carries its own picture. */
export function HowTracks({ locale }: { locale: Locale }) {
  const [on, set] = useState(0), [at, setAt] = useState(0); const box = useRef<HTMLDivElement>(null); const wide = useMedia('(min-width: 1024px) and (min-height: 700px)'), reduced = useReduced(); const live = wide && !reduced;
  const tracks: { t: typeof L.howGoods; s: typeof L.how; v: ReactNode[] }[] = [
    { t: L.howGoods, s: L.how, v: [<DataPlate key="a" locale={locale} />, <ul key="b" aria-hidden className="how-grades">{grades.map((g) => <li key={g.t.en}>{tr(g.t, locale)}</li>)}</ul>, <Whole key="c" />] },
    { t: L.howWork, s: L.howService, v: [<FigureArt key="a" id="consult" className="how-art" />, <FigureArt key="b" id="code" className="how-art" />, <Whole key="c" />] },
  ];
  const jump = (i: number) => { const el = box.current?.firstElementChild; if (el) scrollTo({ top: scrollY + el.getBoundingClientRect().top + (el.clientHeight - innerHeight) * ((i + 0.5) / 3), behavior: 'smooth' }); };
  return <div ref={box}><Scrub pin steps={3} onStep={setAt} off={!live} className="how" data-live={live || undefined}><div className="how-pin"><div className="shell"><div className="flex flex-wrap items-end justify-between gap-6"><h2 className="big">{tr(L.howH, locale)}</h2>
    <div role="group" aria-label={tr(L.howH, locale)} className="flex rounded-xl bg-bg p-1">{tracks.map((x, i) => <button key={x.t.en} type="button" aria-pressed={i === on} onClick={() => set(i)} className={`min-h-11 rounded px-4 text-base transition-colors ${i === on ? 'bg-accent-fill font-semibold text-white' : 'text-soft hover:text-ink'}`}>{tr(x.t, locale)}</button>)}</div></div>
    <ol>{tracks[on].s.map((s, i) => <li key={s.t.en} data-on={i === at || undefined} data-past={i < at || undefined}><div className="how-pic night">{tracks[on].v[i]}</div><div className="how-step"><span aria-hidden>{i + 1}</span><div><h3 className="mid">{live ? <button type="button" onClick={() => jump(i)}>{tr(s.t, locale)}</button> : tr(s.t, locale)}</h3><p>{tr(s.p, locale)}</p></div></div></li>)}</ol></div></div></Scrub></div>;
}
