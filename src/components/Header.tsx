'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ui } from '@/content/site';
import { tr, type Locale } from '@/lib/i18n';
import { Wordmark } from './Mark';

const nav = [['/divisions', ui.divisions], ['/parts', ui.parts], ['/software', ui.software], ['/industries', ui.industries], ['/partners', ui.partners], ['/about', ui.about]] as const;

function ThemeButton({ locale }: { locale: Locale }) {
  const flip = () => {
    const root = document.documentElement; const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; try { localStorage.setItem('omnex-theme', next); } catch {} };
    if ('startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply); else apply();
  };
  return (
    <button type="button" onClick={flip} aria-label={tr(ui.theme, locale)} className="grid size-11 place-items-center rounded-[3px] text-soft hover:text-ink">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10 2.8a7.2 7.2 0 0 1 0 14.4Z" fill="currentColor" /></svg>
    </button>
  );
}

export function Header({ locale }: { locale: Locale }) {
  const path = usePathname() ?? `/${locale}`; const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null);
  const other: Locale = locale === 'en' ? 'ar' : 'en'; const swap = path.replace(/^\/(en|ar)/, `/${other}`);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    addEventListener('keydown', k); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-accent-fill focus:p-3 focus:text-white">{tr(ui.skip, locale)}</a>
      <div className="shell flex h-16 items-center gap-1">
        <Link href={`/${locale}`} aria-label="OMNEX Gulf Solutions" className="me-auto flex items-center py-2"><Wordmark /></Link>
        <nav className="hidden items-center lg:flex" aria-label={tr(ui.menu, locale)}>
          {nav.map(([h, t]) => { const on = path.startsWith(`/${locale}${h}`); return <Link key={h} href={`/${locale}${h}`} aria-current={on ? 'page' : undefined} className={`flex h-16 items-center border-b-[3px] px-3 pt-[3px] text-[16.5px] ${on ? 'border-accent font-semibold' : 'border-transparent hover:text-accent-text'}`}>{tr(t, locale)}</Link>; })}
        </nav>
        <Link href={swap} hrefLang={other} lang={other} className="grid h-11 min-w-11 place-items-center px-2 text-[16px] hover:text-accent-text">{other === 'ar' ? 'عربي' : 'EN'}</Link>
        <ThemeButton locale={locale} />
        <Link href={`/${locale}/quote`} className="btn btn-pri ms-1 !hidden !min-h-11 !px-4 !text-[16px] sm:!inline-flex">{tr(ui.quote, locale)}</Link>
        <button ref={btn} type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)} className="h-11 px-3 font-semibold lg:hidden">{tr(open ? ui.close : ui.menu, locale)}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label={tr(ui.menu, locale)} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }} className="absolute inset-x-0 top-16 h-[calc(100svh-64px)] overflow-y-auto bg-bg px-[var(--gut)] pb-8 lg:hidden">
            {[...nav, ['/contact', ui.contact] as const].map(([h, t]) => <Link key={h} href={`/${locale}${h}`} className="block border-b border-line py-3.5 text-[22px] font-medium">{tr(t, locale)}</Link>)}
            <Link href={`/${locale}/quote`} className="btn btn-pri mt-5 w-full">{tr(ui.quote, locale)}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
