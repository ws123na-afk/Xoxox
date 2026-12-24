'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { assemblies, categories } from '@/content/parts';
import { tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';
import { hasWebGL, useInView, useReduced } from './hooks';

const Scene = dynamic(() => import('./three/AssemblyScene'), { ssr: false });
const W = {
  open: { en: 'Open the assembly', ar: 'فكّك المجموعة' }, need: { en: 'To quote it we need', ar: 'لتسعيرها نحتاج' }, ask: { en: 'Request this part', ar: 'اطلب هذه القطعة' },
  no: { en: 'Parts list', ar: 'قائمة القطع' }, note: { en: 'Generic illustration. Real parts differ by make and model.', ar: 'رسم توضيحي عام. تختلف القطع حسب الماركة والموديل.' }, group: { en: 'Assembly', ar: 'المجموعة' },
};

export function Explorer({ locale }: { locale: Locale }) {
  const box = useRef<HTMLDivElement>(null); const near = useInView(box, '300px'); const seen = useInView(box, '500px', true); const here = useInView(box, '-35%', true); const reduced = useReduced();
  const [gl, setGl] = useState<boolean | null>(null); const [ai, setAi] = useState(0); const [open, setOpen] = useState(0); const [sel, setSel] = useState<string>('hub');
  useEffect(() => setGl(hasWebGL()), []);
  useEffect(() => { if (!here) return; const id = setTimeout(() => setOpen(0.8), 500); return () => clearTimeout(id); }, [here]); // comes apart once, when it is on screen
  const asm = assemblies[ai]; const pick = (id: string) => { setSel(id); setOpen((o) => (o < 0.35 ? 0.8 : o)); };
  return (
    <div>
      <div role="group" aria-label={tr(W.group, locale)} className="flex gap-x-6 overflow-x-auto border-b sm:gap-x-6 border-line-strong">
        {assemblies.map((a, i) => <button key={a.id} type="button" aria-pressed={i === ai} onClick={() => { setAi(i); setSel(a.comps[Math.min(3, a.comps.length - 1)].id); }} className={`min-h-12 shrink-0 whitespace-nowrap border-b-[3px] text-base sm:text-base ${i === ai ? 'border-accent font-semibold' : 'border-transparent text-soft hover:text-ink'}`}>{tr(a.t, locale)}</button>)}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <div ref={box} dir="ltr" className="h-[46svh] min-h-[320px] lg:h-[540px]">{gl && seen && <Scene assembly={asm} open={open} selected={sel} onPick={pick} active={near} still={reduced} />}{gl === false && <FigureArt id="auto" className="mx-auto h-full" />}</div>
          <label className="flex items-center gap-4 pb-4 text-sm lg:pe-10"><span className="whitespace-nowrap">{tr(W.open, locale)}</span>
            <input dir="ltr" type="range" min={0} max={1} step={0.01} value={open} onChange={(e) => setOpen(+e.target.value)} className="h-11 w-full accent-[var(--accent)]" /></label>
          <p className="pb-4 text-sm text-soft">{tr(W.note, locale)}</p>
        </div>
        <ol aria-label={tr(W.no, locale)} className="border-line lg:border-s">{asm.comps.map((c, i) => { const on = c.id === sel; const cat = categories.find((k) => k.id === c.cat); return (
          <li key={c.id} className={`border-b border-line ${on ? 'bg-surface' : ''}`}>
            <button type="button" aria-expanded={on} onClick={() => pick(c.id)} className="flex min-h-13 w-full items-center gap-2 px-4 text-start text-base hover:text-accent-text"><span className={`w-6 shrink-0 tabular-nums font-semibold ${on ? 'text-accent-text' : 'text-soft'}`}>{i + 1}</span><span className={on ? 'font-semibold' : ''}>{tr(c.t, locale)}</span></button>
            {on && <div className="ps-12 pe-6 pb-6"><p className="text-soft">{tr(c.p, locale)}</p><p className="mt-3"><span className="font-semibold">{tr(W.need, locale)}: </span>{tr(c.ask, locale)}</p>
              <Link href={`/${locale}/quote?kind=parts&part=${encodeURIComponent(tr(c.t, locale))}${cat ? `&category=${cat.id}` : ''}`} className="btn btn-pri mt-4 !min-h-11">{tr(W.ask, locale)}</Link></div>}
          </li>); })}</ol>
      </div>
    </div>
  );
}
