'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useActionState, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { State } from './actions';
import type { Field } from '@/lib/resources';
import { label } from '@/lib/resources';
import { useMedia } from '@/components/hooks';

type Act = (s: State, fd: FormData) => Promise<State>;
export const Note = ({ s }: { s: State }) => <p role="status" className={`text-[15px] empty:hidden ${s?.error ? 'text-bad' : 'text-good'}`}>{s?.error ?? s?.ok}</p>;
export function ActionForm({ action, children, className }: { action: Act; children: ReactNode; className?: string }) { const [s, a, busy] = useActionState(action, null); return <form action={a} className={className}><fieldset disabled={busy} className="contents">{children}</fieldset><Note s={s} /></form>; }

export type Opt = { v: string; l: string };
export function RecordForm({ action, fields, values = {}, refs, seats, editing, readOnly }: { action: Act; fields: Field[]; values?: Record<string, unknown>; refs: Record<string, Opt[]>; seats: Opt[]; editing: boolean; readOnly?: boolean }) {
  const [s, a, busy] = useActionState(action, null); const [draft, setDraft] = useState<FormData | null>(null);
  const n = useRef(0), last = useRef(s), box = useRef<HTMLFormElement>(null); if (last.current !== s) { last.current = s; n.current++; } // every answer rebuilds the form once, so what was typed and chosen stays
  useEffect(() => { if (s?.field) { const el = box.current?.elements.namedItem(s.field); (el instanceof RadioNodeList ? el[0] as HTMLElement : el as HTMLElement | null)?.focus(); } }, [s]);
  const val = (k: string) => { const d = s?.error && draft ? draft.get(k) : null; return d !== null ? String(d) : values[k] === null || values[k] === undefined ? '' : String(values[k]); };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form ref={box} key={n.current} action={(fd) => { setDraft(fd); a(fd); }} className="grid items-start gap-5 sm:grid-cols-2">
      <fieldset disabled={busy || readOnly} className="contents">
        {fields.filter((f) => editing || (f.only !== 'edit' && !f.ro)).map((f) => {
          const id = `f-${f.k}`; const base = { id, name: f.k, required: f.req, 'aria-invalid': s?.field === f.k || undefined, 'aria-describedby': s?.field === f.k ? `${id}-e` : f.help ? `${id}-h` : undefined, disabled: f.ro || undefined }; const help = s?.field === f.k ? <span id={`${id}-e`} className="font-normal text-bad">{s.error}</span> : f.help && <span id={`${id}-h`} className="font-normal text-soft">{f.help}</span>;
          const wrap = (x: ReactNode) => <Fragment key={f.k}>{f.g && <h3 className="border-t border-line pt-5 text-[17px] first:border-0 first:pt-0 sm:col-span-2">{f.g}</h3>}{x}</Fragment>;
          if (f.t === 'bool') return wrap(<label key={f.k} className="flex min-h-12 items-center gap-3 self-end"><input type="checkbox" id={id} name={f.k} defaultChecked={val(f.k) === 'true' || val(f.k) === 'on'} className="size-5 accent-[var(--accent)]" />{f.l}</label>);
          if (f.t === 'seats') { const on = new Set(s?.error && draft ? draft.getAll(f.k).map(String) : ((values[f.k] as string[]) ?? [])); return <fieldset key={f.k} className="text-[14.5px] font-medium"><legend className="mb-1.5">{f.l}</legend><div className="flex flex-wrap gap-x-5">{seats.map((o) => <label key={o.v} className="flex min-h-11 items-center gap-2 font-normal"><input type="checkbox" name={f.k} value={o.v} defaultChecked={on.has(o.v)} className="size-5 accent-[var(--accent)]" />{o.l}</label>)}</div>{help}</fieldset>; }
          const opts = f.t === 'select' ? f.opts!.map((v) => ({ v, l: label(v) })) : f.t === 'seat' ? seats : f.t === 'ref' ? refs[f.k] ?? [] : null; const def = val(f.k) || (!editing && f.k === 'approval' ? 'not_applied' : !editing && f.k === 'confirm_rule' ? 'one_other' : !editing && f.req ? (f.t === 'date' && /entry|held|contributed|starts|log_date/.test(f.k) ? today : f.k === 'vat' || f.k === 'stock' || f.k === 'spent' || f.k === 'leads' ? '0' : f.k === 'remind_days' ? '30' : '') : '');
          return wrap(<label key={f.k} className={`field ${f.t === 'long' ? 'sm:col-span-2' : ''}`}><span>{f.l}{f.req ? '' : <span className="font-normal text-soft"> ({f.ro ? 'set by the system' : 'optional'})</span>}</span>
            {opts ? <select {...base} defaultValue={def}><option value="">{f.req ? 'Choose' : 'None'}</option>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select> : f.t === 'long' ? <textarea {...base} defaultValue={def} /> : <input {...base} defaultValue={def} type={f.t === 'date' ? 'date' : f.t === 'email' ? 'email' : f.t === 'url' ? 'url' : 'text'} inputMode={f.t === 'money' || f.t === 'num' ? 'decimal' : f.t === 'int' ? 'numeric' : undefined} />}{help}</label>);
        })}
        {!readOnly && <div className="flex flex-wrap items-center gap-5 sm:col-span-2"><button className="btn btn-pri">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create'}</button><Note s={s} /></div>}
      </fieldset>
    </form>
  );
}
export function StatusButtons({ action, options }: { action: Act; options: { v: string; l: string; primary?: boolean }[] }) {
  const [s, a, busy] = useActionState(action, null); return <form action={a}><div className="flex flex-wrap gap-2">{options.map((o) => <button key={o.v} name="to" value={o.v} disabled={busy} className={`btn !min-h-11 !px-4 !text-[15px] ${o.primary ? 'btn-pri' : 'btn-sec'}`}>{o.l}</button>)}</div><div className="mt-3 empty:hidden has-[:empty]:hidden"><Note s={s} /></div></form>;
}
export function Nav({ groups, badge }: { groups: { g: string; items: { h: string; l: string }[] }[]; badge: Record<string, number> }) {
  const p = usePathname(); const [open, setOpen] = useState(false); const on = (h: string) => (h === '/dashboard' ? p === h : p === h || p.startsWith(`${h}/`));
  const nav = useRef<HTMLElement>(null); const wide = useMedia('(min-width: 1024px)'); const total = Object.values(badge).reduce((a, b) => a + b, 0); const here = groups.findIndex((x) => x.items.some((i) => on(i.h)));
  useEffect(() => { const el = nav.current?.querySelector<HTMLElement>('[aria-current]'), side = nav.current?.closest('aside'); if (el && side && side.scrollHeight > side.clientHeight) { const a = el.getBoundingClientRect(), b = side.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) side.scrollTop += a.top - b.top - b.height / 2; } }, [p]);
  return <><button type="button" aria-expanded={open} aria-controls="dash-nav" onClick={() => setOpen(!open)} className="btn btn-sec !min-h-11 !px-4 lg:!hidden">{open ? 'Close menu' : 'Menu'}{!open && !!total && <b className="menu-n">{total}<span className="sr-only"> waiting for you</span></b>}</button>
    <nav ref={nav} id="dash-nav" aria-label="Dashboard" data-open={open || undefined} className={`${open ? 'block' : 'hidden'} w-full lg:block lg:pb-6`}>{groups.map((x, g) => <details key={x.g} open={wide || g === here || undefined} className="side-group"><summary tabIndex={wide ? -1 : undefined}>{x.g}{x.items.some((i) => badge[i.h]) && <b className="menu-n">{x.items.reduce((a, i) => a + (badge[i.h] ?? 0), 0)}</b>}</summary><ul>{x.items.map((i) => <li key={i.h}><Link href={i.h} onClick={() => setOpen(false)} aria-current={on(i.h) ? 'page' : undefined} className="side-link">{i.l}{!!badge[i.h] && <b>{badge[i.h]}</b>}</Link></li>)}</ul></details>)}</nav></>;
}
/** The halves of the logo, closer together as `pct` rises. At 100 they meet. */
export const Join = ({ pct, reach = 34, className = '' }: { pct: number; reach?: number; className?: string }) => <svg aria-hidden viewBox="4 6 112 108" fill="none" strokeWidth="20" className={`join ${className}`} style={{ '--gap': 1 - pct / 100, '--reach': `${reach}px` } as CSSProperties}><polyline className="join-l" points="4,18 36,60 4,102" stroke="var(--logo-start)" /><polyline className="join-r" points="116,18 84,60 116,102" stroke="var(--logo-end)" /><polygon className="join-c" points="60,52 68,60 60,68 52,60" fill="var(--logo-core)" /></svg>;
export const PrintButton = () => <button type="button" className="btn btn-sec print:hidden" onClick={() => window.print()}>Print or save as PDF</button>;
