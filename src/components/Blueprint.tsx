'use client';
import Link from 'next/link';
import { useState } from 'react';
import { blueprints, categories } from '@/content/parts';
import { tr, type Locale } from '@/lib/i18n';
import { DrawOnView } from './Motion';

const P = (p: { d: string; w?: number }) => <path className="draw" pathLength={1} d={p.d} strokeWidth={p.w ?? 2} />;
const Wheel = ({ x, r = 46 }: { x: number; r?: number }) => <g>{[r, r * 0.6, r * 0.24].map((q) => <circle key={q} className="draw" pathLength={1} cx={x} cy={338} r={q} strokeWidth={2} />)}</g>;

const drawings = {
  mixer: <>
    <P d="M84 292V196q0-10 6-20l34-62q8-14 24-14h96q12 0 12 12v180" /><P d="M120 188l28-56q5-9 15-9h52v65Z" w={1.5} /><P d="M84 236h172M232 124v168M212 206h18" w={1.5} />
    <P d="M74 292h50m92 0h414m92 0h98l14-14V262H256" /><P d="M284 262v-60l34-16M690 262l34-96 26-6" />
    <P d="M318 186c10-52 60-88 130-96l128-14c60 0 108 24 140 62l34 30-22 34-60 30c-60 26-130 30-220 26-70-4-120-28-130-72Z" /><P d="M392 106c-28 40-30 106 0 144M500 84c-34 50-36 120-8 176M622 82c-30 48-32 110-8 164" w={1.5} />
    <P d="M746 164l26-30h40l-10 34-36 12M766 186l70 66 20-8-64-72" /><P d="M284 218h34v24h-34ZM440 262v30M560 262v30" w={1.5} />
    <Wheel x={170} /><Wheel x={580} r={44} /><Wheel x={690} r={44} />
  </>,
  excavator: <>
    <P d="M178 290h252a48 48 0 0 1 0 96H178a48 48 0 0 1 0-96Z" /><P d="M182 308h244a30 30 0 0 1 0 60H182a30 30 0 0 1 0-60Z" w={1.5} />
    {[186, 422].map((x) => <circle key={x} className="draw" pathLength={1} cx={x} cy={338} r={24} strokeWidth={2} />)}{[236, 280, 324, 370].map((x) => <circle key={x} className="draw" pathLength={1} cx={x} cy={356} r={11} strokeWidth={1.5} />)}
    <P d="M250 290v-22h110v22M150 268h270v-34h-34M150 268v-74q0-14 14-14h132v88" /><P d="M172 200h100M172 214h100M172 228h100" w={1.5} />
    <P d="M320 234V124q0-12 12-12h54q10 0 13 10l25 74v38" /><P d="M334 128h46l22 66h-68Z" w={1.5} />
    <P d="M428 226c10-70 50-138 122-160 30-8 60 2 74 26l130 92-16 26-138-84c-26-16-52-8-70 14l-66 92Z" /><P d="M738 184l34-20 22 16-54 118-28-10 24-88" />
    <P d="M716 288l64 14c-4 44-34 72-82 74l-26-14c14-10 22-20 20-38Z" /><P d="M700 374l-10 16M676 364l-12 14" />
    <P d="M452 232l74-88M462 240l74-88M600 84l128 66M606 72l128 66" w={1.5} />
  </>,
};

/** The mixer on its own, shown where 3D is not available. */
export const MixerDrawing = ({ className }: { className?: string }) => <svg viewBox="60 60 800 330" className={className} fill="none" stroke="var(--metal)" strokeLinejoin="round" strokeLinecap="round" aria-hidden>{drawings.mixer}</svg>;

export function Blueprint({ locale }: { locale: Locale }) {
  const [b, setB] = useState(0); const [s, setS] = useState(0); const bp = blueprints[b]; const spot = bp.spots[Math.min(s, bp.spots.length - 1)]; const cat = categories.find((c) => c.id === spot.cat)!;
  return (
    <div className="overflow-hidden rounded-3xl bg-surface">
      <div className="flex gap-x-6 overflow-x-auto border-b sm:gap-x-6 border-line px-6">{blueprints.map((x, i) => <button key={x.id} type="button" aria-pressed={i === b} onClick={() => { setB(i); setS(0); }} className={`min-h-12 shrink-0 whitespace-nowrap border-b-[3px] text-base sm:text-base ${i === b ? 'border-accent font-semibold' : 'border-transparent text-soft hover:text-ink'}`}>{tr(x.t, locale)}</button>)}</div>
      <div className="overflow-x-auto" dir="ltr"><DrawOnView key={bp.id}>
        <div className="relative sm:min-w-[680px]">
          <svg viewBox="0 0 1000 420" className="block w-full" fill="none" stroke="var(--metal)" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
            <path d="M40 386H960" stroke="var(--line-strong)" />
            {drawings[bp.id]}
          </svg>
          {bp.spots.map((p, i) => <button key={i} type="button" aria-pressed={i === s} aria-label={tr(categories.find((c) => c.id === p.cat)!.t, locale)} onClick={() => setS(i)} style={{ left: `${p.x / 10}%`, top: `${(p.y / 420) * 100}%` }} className="absolute grid size-7 sm:size-11 -translate-1/2 place-items-center"><span className={`grid size-6 sm:size-7 place-items-center rounded-full border-2 text-sm font-semibold tabular-nums ${i === s ? 'border-accent-fill bg-accent-fill text-white' : 'border-ink bg-bg'}`}>{i + 1}</span></button>)}
        </div>
      </DrawOnView></div>
      <div className="flex flex-wrap items-center justify-between gap-6 border-t border-line p-6" aria-live="polite"><div><h3 className="text-xl">{tr(cat.t, locale)}</h3><p className="mt-2 text-soft">{tr(cat.items, locale)}</p></div>
        <Link className="btn btn-sec" href={`/${locale}/quote?kind=parts&category=${cat.id}`}>{locale === 'en' ? 'Request these parts' : 'اطلب هذه القطع'}</Link></div>
    </div>
  );
}
