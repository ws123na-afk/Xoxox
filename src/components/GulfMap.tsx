'use client';
import { useState } from 'react';
import map from '@/content/gcc-map.json';
import { markets, marketStatus } from '@/content/site';
import { Scrub } from './Scrub';
import { tr, type Locale } from '@/lib/i18n';

export function GulfMap({ locale }: { locale: Locale }) {
  const [on, setOn] = useState<string>('ae'); const c = map.countries as unknown as Record<string, { d: string; c: [number, number] }>;
  const fill = (id: string, st: string) => (st === 'home' ? '#0077ff' : id === on ? 'var(--line)' : 'var(--raised)');
  return (
    <Scrub end={0.15} className="gulf grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:gap-14">
      <svg viewBox={`0 0 ${map.w} ${map.h}`} className="w-full" aria-hidden><g className="gulf-land">
        {map.context.map((d, i) => <path key={i} d={d} fill="var(--surface)" stroke="var(--line)" strokeWidth="1" />)}
        {markets.map((m) => <path key={m.id} d={c[m.id].d} onClick={() => setOn(m.id)} onPointerEnter={() => setOn(m.id)} className="cursor-pointer transition-[fill] duration-300" fill={fill(m.id, m.status)} stroke={m.id === on ? '#fff' : 'var(--line-strong)'} strokeWidth={m.id === on ? 2.5 : 1.2} />)}
        <g className="gulf-routes">{markets.filter((m) => m.id !== 'ae').map((m) => <path key={m.id} d={`M${c.ae.c[0]} ${c.ae.c[1]}Q${(c.ae.c[0] + c[m.id].c[0]) / 2} ${Math.min(c.ae.c[1], c[m.id].c[1]) - 60} ${c[m.id].c[0]} ${c[m.id].c[1]}`} fill="none" stroke={m.id === on ? '#fff' : 'var(--accent-text)'} strokeWidth="3" strokeDasharray="4 9" strokeLinecap="round" />)}</g>
        <circle cx={c.ae.c[0]} cy={c.ae.c[1]} r="9" fill="#fff" /></g>
      </svg>
      <ul className="border-t border-line">{markets.map((m) => <li key={m.id} className="border-b border-line"><button type="button" aria-expanded={m.id === on} onClick={() => setOn(m.id)} className="w-full py-4 text-start">
        <span className="flex items-baseline justify-between gap-4"><span className="text-xl font-medium tracking-tight">{tr(m.name, locale)}</span><span className={`text-sm ${m.status === 'home' ? 'text-accent-text' : 'text-soft'}`}>{tr(marketStatus[m.status], locale)}</span></span>
        {m.id === on && <span className="mt-2 block text-sm text-soft">{tr(m.note, locale)}</span>}</button></li>)}</ul>
    </Scrub>
  );
}
