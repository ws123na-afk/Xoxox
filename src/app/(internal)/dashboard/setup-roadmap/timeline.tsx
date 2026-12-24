'use client';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
export type Bar = { id: string; code: string | null; title: string; area: string; owners: string[]; who: string; status: string; label: string; from: number | null; to: number | null; when: string; late: boolean; waits: string[] };
/** Every setup item across the 30 days. Pointing at an item marks what it waits for and what waits for it. */
export function Timeline({ bars, people, today }: { bars: Bar[]; people: { v: string; l: string }[]; today: number | null }) {
  const [who, setWho] = useState(''); const [pick, setPick] = useState<string | null>(null);
  const list = bars.filter((b) => !who || b.owners.includes(who)); const on = pick ? list.find((b) => b.id === pick) : undefined;
  const rel = (b: Bar) => (!on || b.id === on.id ? '' : on.waits.includes(b.id) ? 'Finish first' : b.waits.includes(on.id) ? 'Waits for it' : ''); const linked = !!on && list.some((b) => rel(b));
  const shown = today !== null && today >= 1 && today <= 30; const wk = today === null ? -1 : today < 1 ? -1 : today <= 7 ? 0 : today <= 14 ? 1 : today <= 21 ? 2 : today <= 30 ? 3 : -1;
  return <>
    <div className="chips mb-4 flex flex-wrap gap-2" role="group" aria-label="Show items for">{[{ v: '', l: 'Everyone' }, ...people].map((p) => <button key={p.v} type="button" className="chip" aria-pressed={who === p.v} onClick={() => setWho(p.v)}>{p.l}</button>)}</div>
    <p className="key mb-4"><span><i className="k-completed" />Confirmed</span><span><i className="k-review" />Waiting for confirmation</span><span><i className="k-in_progress" />Being worked on</span><span><i className="k-blocked" />Blocked</span><span><i style={{ background: 'var(--todo)' }} />Not started</span>{bars.some((b) => b.status === 'not_required') && <span><i />Not required</span>}{shown && <span><i style={{ background: 'var(--bad)', width: 2 }} />Today</span>}</p>
    <div className="tl rounded-[4px] border border-line bg-surface pb-4" data-pick={linked ? '' : undefined} onMouseLeave={() => setPick(null)}>
      <div className="tl-head"><span>Item</span><div className="tl-weeks">{['Day 1', 'Day 8', 'Day 15', 'Day 22'].map((w, i) => <span key={w} data-now={i === wk ? '' : undefined}>{w}</span>)}</div></div>
      {[...new Set(list.map((b) => b.area))].map((a) => <section key={a}><h2>{a}</h2>{list.filter((b) => b.area === a).map((b) => { const r = rel(b), i = list.indexOf(b), off = b.from === null || b.from > 30 || (b.to ?? 0) < 1; return <Link key={b.id} href={`/dashboard/setup/${b.id}`} className="tl-row" data-on={b.id === on?.id ? '' : undefined} data-rel={r ? '' : undefined} onMouseEnter={() => setPick(b.id)} onFocus={() => setPick(b.id)} onBlur={() => setPick(null)}>
        <span className="tl-name"><span>{b.code} {b.title}<span className="sr-only">, {b.who}, {b.when}, {b.label}</span></span>{r ? <em>{r}</em> : b.late ? <em className="!text-bad">Late</em> : !off && b.to! > 30 ? <em className="!text-soft">{b.when}</em> : !['pending', 'to_verify'].includes(b.status) ? <em className="!text-soft">{b.label}</em> : null}</span>
        <span aria-hidden className="tl-track">{off ? <span className="tl-late">{b.when}</span> : <span className={`tl-bar k-${b.status}`} data-on={b.to! > 30 ? '' : undefined} style={{ '--a': Math.max(1, b.from!), '--b': Math.min(30, b.to!), '--i': i } as CSSProperties} />}{shown && <span className="tl-now" style={{ '--d': today } as CSSProperties} />}</span></Link>; })}</section>)}
      {!list.length && <p className="p-5 text-soft">Nothing is assigned to this person.</p>}</div></>;
}
