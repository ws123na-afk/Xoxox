'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActionState, useState, type CSSProperties, type ReactNode } from 'react';
import type { State } from './actions';
import type { Field } from '@/lib/resources';
import { label } from '@/lib/resources';

type Act = (s: State, fd: FormData) => Promise<State>;
export const Note = ({ s }: { s: State }) => <p role="status" className={`min-h-6 text-[15px] ${s?.error ? 'text-bad' : 'text-good'}`}>{s?.error ?? s?.ok}</p>;
export function ActionForm({ action, children, className }: { action: Act; children: ReactNode; className?: string }) { const [s, a, busy] = useActionState(action, null); return <form action={a} className={className}><fieldset disabled={busy} className="contents">{children}</fieldset><Note s={s} /></form>; }

export type Opt = { v: string; l: string };
export function RecordForm({ action, fields, values = {}, refs, seats, editing, readOnly }: { action: Act; fields: Field[]; values?: Record<string, unknown>; refs: Record<string, Opt[]>; seats: Opt[]; editing: boolean; readOnly?: boolean }) {
  const [s, a, busy] = useActionState(action, null); const [draft, setDraft] = useState<FormData | null>(null);
  const val = (k: string) => { const d = s?.error && draft ? draft.get(k) : null; return d !== null ? String(d) : values[k] === null || values[k] === undefined ? '' : String(values[k]); };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form key={s?.error ? 'err' : 'ok'} action={(fd) => { setDraft(fd); a(fd); }} className="grid items-start gap-5 sm:grid-cols-2">
      <fieldset disabled={busy || readOnly} className="contents">
        {fields.filter((f) => editing || f.only !== 'edit').map((f) => {
          const id = `f-${f.k}`; const base = { id, name: f.k, required: f.req, 'aria-describedby': f.help ? `${id}-h` : undefined }; const help = f.help && <span id={`${id}-h`} className="font-normal text-soft">{f.help}</span>;
          if (f.t === 'bool') return <label key={f.k} className="flex min-h-12 items-center gap-3 self-end"><input type="checkbox" id={id} name={f.k} defaultChecked={val(f.k) === 'true' || val(f.k) === 'on'} className="size-5 accent-[var(--accent)]" />{f.l}</label>;
          if (f.t === 'seats') { const on = new Set(s?.error && draft ? draft.getAll(f.k).map(String) : ((values[f.k] as string[]) ?? [])); return <fieldset key={f.k} className="text-[14.5px] font-medium"><legend className="mb-1.5">{f.l}</legend><div className="flex flex-wrap gap-x-5">{seats.map((o) => <label key={o.v} className="flex min-h-11 items-center gap-2 font-normal"><input type="checkbox" name={f.k} value={o.v} defaultChecked={on.has(o.v)} className="size-5 accent-[var(--accent)]" />{o.l}</label>)}</div></fieldset>; }
          const opts = f.t === 'select' ? f.opts!.map((v) => ({ v, l: label(v) })) : f.t === 'seat' ? seats : f.t === 'ref' ? refs[f.k] ?? [] : null; const def = val(f.k) || (!editing && f.k === 'approval' ? 'not_applied' : !editing && f.k === 'confirm_rule' ? 'one_other' : !editing && f.req ? (f.t === 'date' && /entry|held|contributed|starts/.test(f.k) ? today : f.k === 'vat' || f.k === 'stock' || f.k === 'spent' || f.k === 'leads' ? '0' : f.k === 'remind_days' ? '30' : '') : '');
          return <label key={f.k} className={`field ${f.t === 'long' ? 'sm:col-span-2' : ''}`}><span>{f.l}{f.req ? '' : <span className="font-normal text-soft"> (optional)</span>}</span>
            {opts ? <select {...base} defaultValue={def}><option value="">{f.req ? 'Choose' : 'None'}</option>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select> : f.t === 'long' ? <textarea {...base} defaultValue={def} /> : <input {...base} defaultValue={def} type={f.t === 'date' ? 'date' : f.t === 'email' ? 'email' : f.t === 'url' ? 'url' : 'text'} inputMode={f.t === 'money' ? 'decimal' : f.t === 'int' ? 'numeric' : undefined} />}{help}</label>;
        })}
        {!readOnly && <div className="flex flex-wrap items-center gap-5 sm:col-span-2"><button className="btn btn-pri">{busy ? 'Saving…' : editing ? 'Save changes' : 'Create'}</button><Note s={s} /></div>}
      </fieldset>
    </form>
  );
}
export function StatusButtons({ action, options }: { action: Act; options: { v: string; l: string; primary?: boolean }[] }) {
  const [s, a, busy] = useActionState(action, null); return <form action={a}><div className="flex flex-wrap gap-2">{options.map((o) => <button key={o.v} name="to" value={o.v} disabled={busy} className={`btn !min-h-11 !px-4 !text-[15px] ${o.primary ? 'btn-pri' : 'btn-sec'}`}>{o.l}</button>)}</div><div className="mt-3"><Note s={s} /></div></form>;
}
export function Nav({ groups, badge }: { groups: { g: string; items: { h: string; l: string }[] }[]; badge: Record<string, number> }) {
  const p = usePathname(); const [open, setOpen] = useState(false); const on = (h: string) => (h === '/dashboard' ? p === h : p === h || p.startsWith(`${h}/`));
  return <><button type="button" aria-expanded={open} aria-controls="dash-nav" onClick={() => setOpen(!open)} className="btn btn-sec !min-h-11 !px-4 lg:!hidden">{open ? 'Close menu' : 'Menu'}</button>
    <nav id="dash-nav" aria-label="Dashboard" className={`${open ? 'block' : 'hidden'} w-full pb-6 lg:block`}>{groups.map((x) => <div key={x.g} className="mt-6"><p className="mb-1 px-3 text-[14px] text-soft">{x.g}</p><ul className="grid grid-cols-2 lg:grid-cols-1">{x.items.map((i) => <li key={i.h}><Link href={i.h} onClick={() => setOpen(false)} aria-current={on(i.h) ? 'page' : undefined} className="side-link">{i.l}{!!badge[i.h] && <b>{badge[i.h]}</b>}</Link></li>)}</ul></div>)}</nav></>;
}
/** The halves of the logo, closer together as `pct` rises. At 100 they meet. */
export const Join = ({ pct, reach = 34, className = '' }: { pct: number; reach?: number; className?: string }) => <svg aria-hidden viewBox="4 6 112 108" fill="none" strokeWidth="20" className={`join ${className}`} style={{ '--gap': 1 - pct / 100, '--reach': `${reach}px` } as CSSProperties}><polyline className="join-l" points="4,18 36,60 4,102" stroke="var(--logo-start)" /><polyline className="join-r" points="116,18 84,60 116,102" stroke="var(--logo-end)" /><polygon className="join-c" points="60,52 68,60 60,68 52,60" fill="var(--logo-core)" /></svg>;
export const PrintButton = () => <button type="button" className="btn btn-sec print:hidden" onClick={() => window.print()}>Print or save as PDF</button>;
