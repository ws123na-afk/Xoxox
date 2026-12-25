'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { areas, kindFor, photos, services } from '@/content/services';
import { ui } from '@/content/site';
import { T, tr, type Locale } from '@/lib/i18n';
import { keepInView, keyboardInside } from './hooks';

const text = {
  h: T('Three things, and we can quote', 'ثلاثة أمور، ونبدأ التسعير'),
  p: T('Pick a service. Send what you have. If something is missing, we ask.', 'اختر الخدمة وأرسل ما لديك. وإن نقص شيء سألناك.'),
  more: T('What is included', 'ما تشمله الخدمة'),
};
const list = areas.flatMap((a) => a.s).map((slug) => services.find((s) => s.slug === slug)!).filter((s) => s.open);

/** Pick a service: its photograph opens and what we need arrives as three arrows. Under the name on a phone, beside the list on a wide screen. Resting the mouse on a name picks it; crossing one on the way to the quote button does not. */
export function SendGuide({ locale }: { locale: Locale }) {
  const [on, set] = useState(0);
  const box = useRef<HTMLDivElement>(null); const wait = useRef<{ i: number; id: number } | null>(null); const moved = useRef(false);
  const stop = () => { if (wait.current) clearTimeout(wait.current.id); wait.current = null; };
  const rest = (i: number) => { if (i === on || wait.current?.i === i) return; stop(); wait.current = { i, id: window.setTimeout(() => { wait.current = null; if (!keyboardInside(box.current)) set(i); }, 160) }; };
  useEffect(() => stop, []);
  useEffect(() => { if (!moved.current) { moved.current = true; return; } return keepInView(box.current?.querySelector('button[aria-expanded=true]'), '(max-width:1023px)', 60); }, [on]);
  const answer = (i: number, id: string) => { const s = list[i]; return <div key={s.slug} id={id} className="want-out"><i aria-hidden className="want-pic" style={{ backgroundImage: `url(/${photos[s.slug]}.webp)` }} />
    <ul>{s.send.map((x) => <li key={x.en}><span>{tr(x, locale)}</span></li>)}</ul>
    <div className="want-go"><Link className="btn btn-pri" href={`/${locale}/quote?activity=${kindFor(s) === 'parts' ? 'parts' : s.slug}`}>{tr(ui.quote, locale)}</Link><Link className="want-more" href={`/${locale}/services/${s.slug}`}>{tr(text.more, locale)}</Link></div></div>; };
  return <section className="wants night"><div className="shell"><div className="wants-top"><h2 className="big">{tr(text.h, locale)}</h2><p>{tr(text.p, locale)}</p></div>
    <div ref={box} className="wants-in"><ul className="wants-list">{list.map((s, i) => <li key={s.slug}>
      <button type="button" aria-expanded={on === i} onClick={() => { stop(); set(i); }} onPointerLeave={stop} onPointerMove={(e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) rest(i); }}>{tr(s.t, locale)}</button>
      <div className="lg:hidden" aria-live="polite">{on === i && answer(i, 'want-small')}</div></li>)}</ul>
      <div className="wants-side" aria-live="polite">{answer(on, 'want')}</div></div></div></section>;
}
