'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { advisor as A } from '@/content/advisor';
import { tr, type Locale } from '@/lib/i18n';

/** Pick a problem, see the first step and what you receive. On a phone the answer opens under the question; on a wide screen it sits beside the list. */
export function Advisor({ locale }: { locale: Locale }) {
  const [on, set] = useState(0);
  const answer = (i: number, id: string) => { const x = A.items[i]; return <div key={i} id={id} className="answer"><h3>{tr(A.first, locale)}</h3><p className="first">{tr(x.first, locale)}</p><h3>{tr(A.get, locale)}</h3><ul>{x.get.map((g) => <li key={g.en}>{tr(g, locale)}</li>)}</ul><Link className="btn btn-pri" href={`/${locale}/quote?activity=${x.s}&ask=${i}`}>{tr(A.go, locale)}</Link></div>; };
  return <div id="advisor" className="scroll-mt-28"><h2 className="big max-w-[18ch]">{tr(A.h, locale)}</h2><p className="mt-4 max-w-[52ch] text-lg text-soft">{tr(A.p, locale)}</p>
    <div className="mt-10 grid gap-x-16 lg:grid-cols-[1fr_1.1fr]"><ul className="ask self-start">{A.items.map((x, i) => <li key={x.q.en}>
      <button type="button" aria-expanded={on === i} aria-controls={on === i ? 'advisor-answer' : undefined} onClick={() => set(i)}>{tr(x.q, locale)}<ArrowRight size={22} aria-hidden /></button>
      {on === i && <div className="lg:hidden">{answer(i, 'advisor-answer-small')}</div>}</li>)}</ul>
      <div className="hidden lg:block" aria-live="polite">{answer(on, 'advisor-answer')}</div></div></div>;
}
