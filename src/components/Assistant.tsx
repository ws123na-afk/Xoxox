'use client';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { X } from '@phosphor-icons/react/dist/ssr';
import { anum, answers, featured, match, whatsappLink } from '@/content/assistant';
import { company } from '@/content/site';
import { addToDraft } from '@/lib/draft';
import { tr, type Locale, type T } from '@/lib/i18n';

const SEEN = 'omnex-anum';
const Arrows = () => <svg viewBox="-6 6 132 108" width="26" height="22" fill="none" strokeWidth="20" stroke="currentColor" aria-hidden><polyline points="4,18 36,60 4,102" /><polyline points="116,18 84,60 116,102" /><polygon points="60,50 70,60 60,70 50,60" fill="currentColor" stroke="none" /></svg>;

type Entry = { q: string; a?: string; from?: T; ai?: boolean };
/** Anum: a corner helper. Common questions show published copy at once. Typed questions go to our own AI route, and fall back to published copy when it is off, busy or unsure. Hands over to the request form or WhatsApp. */
export function Assistant({ locale }: { locale: Locale }) {
  const t = (x: T) => tr(x, locale); const uid = useId(); const path = usePathname() ?? ''; const router = useRouter();
  const [open, setOpen] = useState(false); const [hello, setHello] = useState(false); const [log, setLog] = useState<Entry[]>([]); const [typed, setTyped] = useState(''); const [num, setNum] = useState(''); const [note, setNote] = useState<T | null>(null);
  const btn = useRef<HTMLButtonElement>(null); const top = useRef<HTMLHeadingElement>(null); const last = useRef<HTMLHeadingElement>(null); const box = useRef<HTMLDivElement>(null); const call = useRef<AbortController | null>(null); const jump = useRef(false); const field = useRef<HTMLInputElement>(null);
  const formHere = path === `/${locale}/quote`; const quiet = formHere || path === `/${locale}/contact`;
  const chat = whatsappLink(company.whatsapp, t(anum.message));
  const seen = () => { setHello(false); try { sessionStorage.setItem(SEEN, '1'); } catch {} };
  const show = () => { seen(); setOpen(true); }; const reset = () => { call.current?.abort(); call.current = null; setLog([]); setTyped(''); }; const shut = () => { setOpen(false); reset(); setNote(null); btn.current?.focus(); };
  useEffect(() => { setOpen(false); reset(); setNote(null); return () => call.current?.abort(); }, [path]);
  useEffect(() => { // greets once per tab, never over a form
    if (quiet || open) { setHello(false); return; } try { if (sessionStorage.getItem(SEEN)) return; } catch { return; }
    const id = setTimeout(() => { try { if (sessionStorage.getItem(SEEN)) return; } catch { return; } if (!document.activeElement?.matches('input, textarea, select')) setHello(true); }, 7000); return () => clearTimeout(id);
  }, [quiet, open, path]);
  useEffect(() => { if (!hello) return; const id = setTimeout(seen, 12000); return () => clearTimeout(id); }, [hello]); // then steps aside; the button stays
  useEffect(() => { if (!open) return; top.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  useEffect(() => { // keeps the newest question at the top of the panel; focus moves only when a listed question was pressed, because that button is gone
    if (!last.current || !box.current) return; box.current.scrollTop += last.current.getBoundingClientRect().top - box.current.getBoundingClientRect().top - 20; if (jump.current) { jump.current = false; last.current.focus({ preventScroll: true }); }
  }, [log]);
  const hand = (f: 'part_number' | 'vin') => {
    const v = num.trim(); if (!v) { setNote(anum.empty); field.current?.focus(); return; } if (formHere) { setNote(anum.here); return; }
    const r = addToDraft(() => sessionStorage, f, v); if (r === 'written') { setNum(''); router.push(`/${locale}/quote?kind=parts`); } else setNote(r === 'kept' ? anum.kept : anum.blocked);
  };
  const busy = log.length > 0 && log[log.length - 1].a === undefined;
  const ask = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const q = typed.trim(); if (!q || call.current) return; // the ref, not `busy`: it is already set when a second press arrives before the next render
    const past = log.filter((x) => x.a).slice(-2).map((x) => ({ q: x.q.slice(0, 300), a: x.a!.slice(0, 900) })); const c = new AbortController(); call.current = c; setTyped(''); setLog((l) => [...l, { q }]);
    const id = setTimeout(() => c.abort('slow'), 15000); let a: string | null = null;
    try { const r = await fetch('/api/assistant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, past }), signal: c.signal }); if (r.status === 200) a = (await r.json()).a; } catch {} finally { clearTimeout(id); }
    if (call.current !== c) return; call.current = null; const m = a ? null : match(q); // closed, moved on or replaced: say nothing
    setLog((l) => [...l.slice(0, -1), a ? { q, a, ai: true } : { q, a: t(m?.a ?? anum.unknown), from: m?.q }]);
  };
  return (
    <aside className="anum" aria-label={t(anum.role)}>
      {hello && !open && <div className="anum-hello"><p role="status">{t(anum.hello)}</p><button type="button" aria-label={t(anum.hide)} onClick={seen}><X size={18} aria-hidden /></button></div>}
      {open && <section id={`${uid}-panel`} role="dialog" aria-labelledby={`${uid}-h`} className="anum-panel" data-lenis-prevent>
        <header><i aria-hidden className="anum-pic" /><span className="anum-mark"><Arrows /></span><div><h2 ref={top} tabIndex={-1} id={`${uid}-h`}>{t(anum.name)}</h2><p>{t(anum.role)}</p></div><button type="button" aria-label={t(anum.close)} onClick={shut}><X size={22} aria-hidden /></button></header>
        <div ref={box} className="anum-body">
          {log.length > 0 ? <div className="anum-log">{log.map((x, i) => <div key={i}><h3 ref={i === log.length - 1 ? last : undefined} tabIndex={-1} dir="auto">{x.q}</h3>{x.from && <p className="anum-from">{t(anum.closest)}: {t(x.from)}</p>}{x.a === undefined ? <p className="anum-wait">{t(anum.thinking)}<i aria-hidden /></p> : <p className="anum-answer" dir="auto">{x.a}</p>}{x.ai && <p className="anum-from">{t(anum.ai)}</p>}</div>)}</div> : <>
            <div className="anum-number"><label className="field"><span>{t(anum.number)}</span><input ref={field} value={num} onChange={(e) => { setNum(e.target.value); setNote(null); }} dir="ltr" maxLength={60} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby={`${uid}-n`} /></label>
              <div><button type="button" className="btn btn-pri" onClick={() => hand('part_number')}>{t(anum.asPart)}</button><button type="button" className="btn btn-sec" onClick={() => hand('vin')}>{t(anum.asVin)}</button></div>
              <p id={`${uid}-n`} role="status">{note && t(note)}</p></div>
            <h3>{t(anum.common)}</h3><ul>{featured.map((id) => answers.find((x) => x.id === id)!).map((x) => <li key={x.id}><button type="button" onClick={() => { jump.current = true; setLog([{ q: t(x.q), a: t(x.a) }]); }}>{t(x.q)}</button></li>)}</ul></>}
          <form onSubmit={ask}><label className="field"><span>{t(anum.ask)}</span><input name="q" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={300} autoComplete="off" enterKeyHint="send" dir="auto" /></label><button className="btn btn-sec" aria-disabled={busy}>{t(anum.send)}</button></form>
          {log.length > 0 && <button type="button" className="anum-back" onClick={() => { reset(); top.current?.focus(); }}>{t(anum.back)}</button>}
          <p className="sr-only" role="status">{log.length > 0 && (busy ? t(anum.thinking) : jump.current ? '' : log[log.length - 1].a)}</p>
          <p className="anum-private">{t(anum.private)}</p>
        </div>
        <footer>{chat && <a className="btn btn-pri" href={chat} target="_blank" rel="noopener noreferrer">{t(anum.whatsapp)}</a>}<Link className={`btn ${chat ? 'btn-sec' : 'btn-pri'}`} href={`/${locale}/quote`} onClick={() => { if (formHere) shut(); }}>{t(anum.form)}</Link></footer>
      </section>}
      <button ref={btn} type="button" className="anum-open" aria-expanded={open} aria-controls={open ? `${uid}-panel` : undefined} onClick={() => (open ? shut() : show())}><Arrows /><span>{t(anum.open)}</span></button>
    </aside>
  );
}
