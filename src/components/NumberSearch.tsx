'use client';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { T, tr, type Locale } from '@/lib/i18n';

const L = { l: T('Part number', 'رقم القطعة'), go: T('Find part', 'ابحث عن القطعة') };
/** Part number box. Opens the parts page with the search already run. Works as a plain GET form without script. */
export function NumberSearch({ locale, id }: { locale: Locale; id: string }) {
  const router = useRouter(); const box = useRef<HTMLInputElement>(null);
  return (
    <form role="search" action={`/${locale}/parts`} className="w-full max-w-[560px]" onSubmit={(e) => { e.preventDefault(); const q = box.current!.value.trim(); if (!q) return box.current!.focus(); router.push(`/${locale}/parts?q=${encodeURIComponent(q)}`); }}>
      <label htmlFor={id} className="mb-2 block text-[15.5px] font-semibold">{tr(L.l, locale)}</label>
      <div className="flex border-2 border-ink bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-text">
        <input ref={box} id={id} name="q" dir="ltr" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} className="min-h-14 w-full min-w-0 bg-transparent px-4 text-[20px] font-medium tabular-nums outline-none!" />
        <button className="shrink-0 bg-accent-fill px-5 font-semibold text-white hover:bg-[#0f57cf]">{tr(L.go, locale)}</button>
      </div>
    </form>
  );
}
