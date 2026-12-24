'use client';
import { Suspense, useEffect, useState } from 'react';
import { T, tr, type Locale } from '@/lib/i18n';
import { EnquiryForm } from './EnquiryForm';

type Option = { id: 'supplier' | 'distributor'; t: T2; p: T2 }; type T2 = { en: string; ar: string };
/** One form for both kinds of partner. The address (#supplier or #distributor) can choose for the visitor. */
export function PartnerForm({ locale, options }: { locale: Locale; options: readonly Option[] }) {
  const [on, set] = useState<Option['id']>('supplier'); const o = options.find((x) => x.id === on)!;
  useEffect(() => { const read = () => { const h = location.hash.slice(1); if (h === 'supplier' || h === 'distributor') set(h); }; read(); addEventListener('hashchange', read); return () => removeEventListener('hashchange', read); }, []);
  return <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]"><div><fieldset><legend className="mid mb-4 font-semibold">{tr(T('What describes you?', 'ما الذي يصفك؟'), locale)}</legend><div className="flex flex-wrap gap-3">{options.map((x) => <label key={x.id} id={x.id} className="choice"><input type="radio" name="partner-kind" className="sr-only" checked={x.id === on} onChange={() => set(x.id)} />{tr(x.t, locale)}</label>)}</div></fieldset>
    <p aria-live="polite" className="mt-8 max-w-[46ch] text-lg text-soft">{tr(o.p, locale)}</p></div><Suspense fallback={<div className="min-h-[900px]" />}><EnquiryForm locale={locale} fixed={on} /></Suspense></div>;
}
