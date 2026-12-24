import Link from 'next/link';
import { CaretDown, Check, ClipboardText, MagnifyingGlass, Scales, SealCheck, X } from '@phosphor-icons/react/dist/ssr';
import { landing as L } from '@/content/landing';
import { about, ui } from '@/content/site';
import { tr, type Locale } from '@/lib/i18n';
import { NumberSearch } from './NumberSearch';
import { Tagline } from './Tagline';

type P = { locale: Locale };
const icons = { fit: MagnifyingGlass, compare: Scales, inspect: SealCheck, write: ClipboardText } as const;

export function Hero({ locale }: P) {
  return <section className="shell flex flex-col items-center pb-12 pt-32 text-center md:pt-40">
    <h1 className="mega grad max-w-[680px]">{tr(L.h1, locale)}</h1>
    <p className="mt-6 max-w-[620px] text-lg text-soft">{tr(L.sub, locale)}</p>
    <div className="mt-8 flex w-full justify-center text-start"><NumberSearch locale={locale} id="hero-number" /></div>
    <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium">{L.proof.map((x) => <li key={x.en} className="flex items-center gap-2"><Check size={18} weight="bold" className="text-accent-text" aria-hidden />{tr(x, locale)}</li>)}</ul>
  </section>;
}
export function Problem({ locale }: P) {
  const col = (h: { en: string; ar: string }, i: 0 | 1) => <div className={`rounded-2xl p-6 md:p-8 ${i ? 'night' : 'bg-surface'}`}><h3 className="mid">{tr(h, locale)}</h3><ul className="mt-6 grid gap-4">{L.pairs.map((p) => <li key={p[i].en} className={`flex gap-3 text-lg ${i ? '' : 'text-soft'}`}>{i ? <Check size={24} weight="bold" className="mt-0.5 shrink-0 text-accent-text" aria-hidden /> : <X size={24} weight="bold" className="mt-0.5 shrink-0" aria-hidden />}{tr(p[i], locale)}</li>)}</ul></div>;
  return <><div className="mx-auto max-w-[680px] text-center"><h2 className="big">{tr(L.problemH, locale)}</h2><p className="mt-4 text-lg text-soft">{tr(L.problemP, locale)}</p></div><div className="mt-12 grid gap-4 md:grid-cols-2">{col(L.usual, 0)}{col(L.ours, 1)}</div></>;
}
export function Benefits({ locale }: P) {
  return <><h2 className="big mx-auto max-w-[680px] text-center">{tr(L.benefitsH, locale)}</h2><ul className="mt-12 grid gap-4 sm:grid-cols-2">{L.benefits.map((b) => { const I = icons[b.i as keyof typeof icons]; return <li key={b.t.en} className="rounded-2xl bg-surface p-6 md:p-8"><I size={40} weight="duotone" className="text-accent-text" aria-hidden /><h3 className="mid mt-8">{tr(b.t, locale)}</h3><p className="mt-2 max-w-[44ch] text-soft">{tr(b.p, locale)}</p></li>; })}</ul></>;
}
export const TaglineSection = ({ locale }: P) => <section className="shell py-24 md:py-24"><Tagline text={tr(L.tagline, locale)} /></section>;
export function How({ locale }: P) {
  return <><h2 className="big text-center">{tr(L.howH, locale)}</h2><ol className="mt-12 grid gap-4 md:grid-cols-3">{L.how.map((s, i) => <li key={s.t.en} className="rounded-2xl border border-line p-6 md:p-8"><span aria-hidden className="grid size-12 place-items-center rounded-full bg-accent-fill text-xl font-semibold text-white">{i + 1}</span><h3 className="mid mt-8">{tr(s.t, locale)}</h3><p className="mt-2 text-soft">{tr(s.p, locale)}</p></li>)}</ol></>;
}
export function Proof({ locale }: P) {
  return <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16"><div><h2 className="big">{tr(L.proofH, locale)}</h2><p className="mt-4 max-w-[40ch] text-lg text-soft">{tr(L.proofP, locale)}</p></div><ul className="grid gap-3">{about.rules.map((r) => <li key={r.en} className="flex gap-4 rounded-2xl bg-surface p-6 text-lg font-medium"><SealCheck size={24} weight="fill" className="mt-0.5 shrink-0 text-accent-text" aria-hidden />{tr(r, locale)}</li>)}</ul></div>;
}
export function Faq({ locale }: P) {
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: L.faq.map((f) => ({ '@type': 'Question', name: tr(f.q, locale), acceptedAnswer: { '@type': 'Answer', text: tr(f.a, locale) } })) };
  return <div className="mx-auto max-w-[800px]"><h2 className="big text-center">{tr(L.faqH, locale)}</h2><div className="mt-12 grid gap-3">{L.faq.map((f) => <details key={f.q.en} className="group rounded-2xl bg-surface"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{tr(f.q, locale)}<CaretDown size={20} weight="bold" className="shrink-0 transition-transform duration-500 group-open:rotate-180" aria-hidden /></summary><p className="max-w-[64ch] px-6 pb-6 text-soft">{tr(f.a, locale)}</p></details>)}</div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} /></div>;
}
export function FinalCta({ locale }: P) {
  return <section className="shell pb-16"><div className="night flex flex-col items-center rounded-3xl px-6 py-16 text-center md:py-24"><h2 className="big max-w-[680px]">{tr(L.finalH, locale)}</h2><p className="mt-4 max-w-[52ch] text-lg text-soft">{tr(L.finalP, locale)}</p><div className="mt-8 flex w-full justify-center text-start"><NumberSearch locale={locale} id="closing-number" /></div><p className="mt-6 text-sm text-soft"><Link className="font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/contact`}>{tr(ui.contact, locale)}</Link></p></div></section>;
}
