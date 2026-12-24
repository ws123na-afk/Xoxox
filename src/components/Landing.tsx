import { Reveal } from './Motion';
import Link from 'next/link';
import { CaretDown } from '@phosphor-icons/react/dist/ssr';
import { landing as L } from '@/content/landing';
import { tr, type Locale } from '@/lib/i18n';
import { NumberSearch } from './NumberSearch';

type P = { locale: Locale };

export function Faq({ locale }: P) {
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: L.faq.map((f) => ({ '@type': 'Question', name: tr(f.q, locale), acceptedAnswer: { '@type': 'Answer', text: tr(f.a, locale) } })) };
  return <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.6fr]"><h2 className="big self-start lg:sticky lg:top-32">{tr(L.faqH, locale)}</h2><div className="border-t border-line-strong">{L.faq.map((f) => <details key={f.q.en} className="group border-b border-line"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-xl font-semibold transition-colors hover:text-accent-text [&::-webkit-details-marker]:hidden">{tr(f.q, locale)}<CaretDown size={20} weight="bold" className="shrink-0 transition-transform duration-500 group-open:rotate-180" aria-hidden /></summary><p className="max-w-[60ch] pb-7 text-lg text-soft">{tr(f.a, locale)}</p></details>)}</div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} /></div>;
}
/** `work` is for pages about projects, where a part number is not the question. */
export function FinalCta({ locale, work }: P & { work?: boolean }) {
  return <section className="shell pb-16"><Reveal><div className="meet night flex flex-col items-center rounded-3xl px-6 py-16 text-center md:py-32"><i aria-hidden /><i aria-hidden /><h2 className="big max-w-[680px]">{tr(work ? L.workH : L.finalH, locale)}</h2><p className="mt-4 max-w-[52ch] text-lg text-soft">{tr(work ? L.workP : L.finalP, locale)}</p>{work ? <Link className="btn btn-pri mt-8" href={`/${locale}/quote?kind=general`}>{tr(L.workA, locale)}</Link> : <><div className="mt-8 flex w-full justify-center text-start"><NumberSearch locale={locale} id="closing-number" /></div><p className="mt-4 text-sm text-soft"><Link className="inline-flex min-h-11 items-center font-semibold text-accent-text underline underline-offset-4" href={`/${locale}/quote?kind=general`}>{tr(L.other, locale)}</Link></p></>}</div></Reveal></section>;
}
