'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { ui } from '@/content/site';
import { activities, groups, inGroup, photos } from '@/content/services';
import { T, tr, type Locale } from '@/lib/i18n';
import { FigureArt } from './Figures';

const L = { h: T('Ten activities, one team', 'عشرة أنشطة وفريق واحد'), p: T('Parts and devices we trade, technology we build, and introductions we make.', 'قطع وأجهزة نتاجر بها، وتقنية نبنيها، ووساطة نعرّف فيها المشترين بالمصنّعين.') };

/** The ten activities as one list. On wide screens the drawing board beside it follows the pointer and the keyboard; it repeats what each page says, so it is hidden from screen readers. */
export function ActivityBoard({ locale }: { locale: Locale }) {
  const [on, set] = useState(activities[0].slug); const a = activities.find((x) => x.slug === on)!;
  return <>
    <h2 className="big max-w-[20ch]">{tr(L.h, locale)}</h2><p className="mt-4 max-w-[56ch] text-lg text-soft">{tr(L.p, locale)}</p>
    <div className="mt-10 grid gap-x-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:mt-14">
      <div className="grid gap-10">{groups.map((g) => <section key={g.id} aria-labelledby={`act-${g.id}`}>
        <h3 id={`act-${g.id}`} className="pb-3 text-base text-soft">{tr(g.t, locale)}</h3>
        <ul className="border-t border-line-strong">{inGroup(g.id).map((s) => <li key={s.slug} className="border-b border-line">
          <Link href={`/${locale}/services/${s.slug}`} onPointerEnter={() => set(s.slug)} onFocus={() => set(s.slug)} data-on={s.slug === on} className="act-row group grid grid-cols-[56px_1fr_auto] items-center gap-x-4 py-4 lg:grid-cols-[1fr_auto] lg:py-3">
            <FigureArt id={s.figure} className="fig-sm size-14 lg:hidden" />
            <span><span className="act-name block text-xl font-semibold leading-snug tracking-tight lg:text-[30px]">{tr(s.t, locale)}</span><span className="mt-1 block text-soft lg:sr-only">{tr(s.lead, locale)}</span>{!s.open && <span className="mt-1 block text-sm font-medium text-warn">{tr(ui.later, locale)}</span>}</span>
            <ArrowRight size={22} className="act-arrow text-accent-text rtl:-scale-x-100" aria-hidden />
          </Link></li>)}</ul></section>)}</div>
      <div aria-hidden className="hidden lg:block"><div key={a.slug} className="night redraw sticky top-28 flex min-h-[680px] flex-col overflow-hidden rounded-2xl p-10">
        {photos[a.slug] ? <div className="board-photo" style={{ backgroundImage: `url(/${photos[a.slug]}.webp)` }} /> : <FigureArt id={a.figure} className="board-art mx-auto w-full max-w-[380px] flex-1" />}
        <p className="mt-6 text-xl font-medium">{tr(a.lead, locale)}</p>
        <ul className="mt-4 grid gap-1 text-soft">{a.does.slice(0, 3).map((x) => <li key={x.en}>{tr(x, locale)}</li>)}</ul>
      </div></div>
    </div></>;
}
