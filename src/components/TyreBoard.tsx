'use client';
import { useState } from 'react';
import { advice, fleetNo, km, LIMITS, tyres, type Tyre } from '@/content/tyres';
import { T, tr, type Locale } from '@/lib/i18n';

const L = {
  sample: T('Sample data. Real limits are set by each fleet.', 'بيانات توضيحية. يحدد كل أسطول حدوده الخاصة.'), front: T('Front', 'الأمام'), pos: T('Position', 'الموضع'), tread: T('Tread depth', 'عمق المداس'), psi: T('Pressure', 'الضغط'), run: T('Distance on this tyre', 'المسافة على هذا الإطار'), cost: T('Cost per 1,000 km', 'التكلفة لكل 1,000 كم'),
  key: T('Numbers on the tyres are tread depth in millimetres.', 'الأرقام على الإطارات هي عمق المداس بالمليمتر.'), need: T('Needs attention', 'يحتاج إلى متابعة'), axle: T('Axle', 'محور'), left: T('left', 'يسار'), right: T('right', 'يمين'), outer: T('outer', 'خارجي'), inner: T('inner', 'داخلي'),
};
const AXLE_Y = [92, 200, 432, 540];
const place = (t: Tyre) => { const right = t.side === 'R'; const x = t.slot === 'S' ? 52 : t.slot === 'O' ? 26 : 66; return { x: right ? 360 - x : x, y: AXLE_Y[t.axle - 1] }; };

/** Top view of an 8x4 mixer with its twelve tyres. The vehicle always points up, so left on screen is left on the truck. */
export function TyreBoard({ locale }: { locale: Locale }) {
  const t = (x: { en: string; ar: string }) => tr(x, locale); const [on, setOn] = useState('3RI'); const cur = tyres.find((x) => x.id === on)!; const adv = advice(cur);
  const name = (x: Tyre) => `${t(L.axle)} ${x.axle}, ${t(x.side === 'L' ? L.left : L.right)}${x.slot === 'S' ? '' : `, ${t(x.slot === 'O' ? L.outer : L.inner)}`}`;
  const flagged = tyres.filter((x) => advice(x).level !== 'ok');
  const rows = [[L.tread, `${cur.tread} mm`], [L.psi, `${cur.psi} psi`], [L.run, `${km(cur.run)} km`], [L.cost, `AED ${((cur.price / cur.run) * 1000).toFixed(2)}`]] as const;
  return (
    <div className="grid overflow-hidden rounded-3xl bg-surface md:grid-cols-[minmax(300px,400px)_1fr]">
      <div className="border-b border-line p-4 md:border-b-0 md:border-e" dir="ltr">
        <div className="relative mx-auto w-full max-w-[360px]" style={{ aspectRatio: '360 / 630' }}>
          <svg viewBox="0 0 360 630" className="absolute inset-0 size-full" fill="none" stroke="var(--metal)" strokeWidth="2" aria-hidden>
            <path d="M104 24q0-14 14-14h124q14 0 14 14v112H104Z" /><path d="M116 34h128l-8 34H124Z" /><path d="M140 136v474h20V136m40 0v474h20V136" />
            {AXLE_Y.map((y) => <path key={y} d={`M46 ${y}h268`} strokeWidth="5" />)}
            <path d="M126 176h108q22 60 22 170t-34 200h-84q-34-90-34-200t22-170Z" fill="var(--bg)" /><path d="M116 250q64 26 128 0M106 372q74 28 148 0M118 480q62 22 124 0" /><path d="M148 546l10 48h44l10-48" />
          </svg>
          {tyres.map((x) => { const p = place(x), lv = advice(x).level, sel = x.id === on; return (
            <button key={x.id} type="button" aria-pressed={sel} aria-label={`${name(x)}, ${x.tread} mm, ${x.psi} psi`} onClick={() => setOn(x.id)} style={{ left: `${(p.x / 360) * 100}%`, top: `${(p.y / 630) * 100}%`, width: '10%', height: '13.6%' }}
              className={`absolute flex -translate-1/2 before:absolute before:-inset-x-[4px] before:-inset-y-2 before:content-[''] items-center justify-center rounded-[5px] border-2 text-sm font-semibold tabular-nums leading-none text-white transition-transform hover:scale-105 ${sel ? 'z-10 outline-3 outline-offset-2 outline-accent' : ''} ${lv === 'stop' ? 'border-[#8f1d16] bg-[#b3261e]' : lv === 'plan' ? 'border-[#6d4700] bg-[#8a5a00]' : 'border-[#0a1322] bg-[#2a3850]'}`}>
              <span aria-hidden>{x.tread}</span></button>); })}
        </div><p className="mt-3 text-center text-sm text-soft" dir="auto">{t(L.key)}</p>
      </div>
      <div className="flex flex-col p-6 md:p-8">
        <div aria-live="polite"><p className="text-soft">{fleetNo}</p><h3 className="mid mt-1">{name(cur)}</h3>
          <dl className="mt-4 border-t border-line">{rows.map(([l, v]) => <div key={l.en} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-soft">{t(l)}</dt><dd dir="ltr" className="font-semibold tabular-nums">{v}</dd></div>)}</dl>
          <p className={`mt-4 min-h-14 font-medium ${adv.level === 'stop' ? 'text-bad' : adv.level === 'plan' ? 'text-warn' : 'text-good'}`}>{t(adv.t)}</p></div>
        <h4 className="mt-6 font-semibold">{t(L.need)}</h4>
        <ul className="mt-2 border-t border-line">{flagged.map((x) => <li key={x.id} className="border-b border-line"><button type="button" onClick={() => setOn(x.id)} className="flex min-h-11 w-full flex-wrap items-baseline justify-between gap-x-4 py-2 text-start hover:underline"><span>{name(x)}</span><span className={advice(x).level === 'stop' ? 'text-bad' : 'text-warn'}>{t(advice(x).s)}</span></button></li>)}</ul>
        <p className="mt-auto pt-6 text-sm text-soft">{t(L.sample)} <bdi>{LIMITS.steer} mm / {LIMITS.drive} mm / {LIMITS.psi} psi</bdi></p>
      </div>
    </div>
  );
}
