'use client';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { T, tr, type Locale } from '@/lib/i18n';

const L = { go: T('Get a quotation', 'احصل على عرض سعر'), ph: T('Part number or VIN', 'رقم القطعة أو الهيكل') };
/** The page's one primary action: number in, quotation form out with the number filled in. An empty box still opens the form. Works without script. */
export function NumberSearch({ locale, id }: { locale: Locale; id: string }) {
  const router = useRouter(); const box = useRef<HTMLInputElement>(null);
  return (
    <form action={`/${locale}/quote`} className="w-full max-w-[560px]" onSubmit={(e) => { e.preventDefault(); const q = box.current!.value.trim(); router.push(`/${locale}/quote?kind=parts${q ? `&number=${encodeURIComponent(q)}` : ''}`); }}>
      <label htmlFor={id} className="sr-only">{tr(L.ph, locale)}</label>
      <div className="flex flex-col gap-2 rounded-2xl border border-line-strong bg-bg p-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-text sm:flex-row">
        <input ref={box} id={id} name="number" placeholder={tr(L.ph, locale)} dir="auto" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} className="min-h-12 w-full min-w-0 bg-transparent px-4 text-lg font-medium outline-none!" />
        <button className="btn btn-pri !rounded-lg gap-2">{tr(L.go, locale)}<ArrowRight size={18} weight="bold" className="rtl:rotate-180" aria-hidden /></button>
      </div>
    </form>
  );
}
