'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ui } from '@/content/site';
import { tr, type Locale } from '@/lib/i18n';
import { useReduced } from './hooks';
import { Wordmark } from './Mark';

const EASE = [0.22, 1, 0.36, 1] as const;
const nav = [['/divisions', ui.divisions], ['/parts', ui.parts], ['/software', ui.software], ['/industries', ui.industries], ['/partners', ui.partners], ['/about', ui.about]] as const;

function ThemeButton({ locale }: { locale: Locale }) {
  const flip = () => {
    const root = document.documentElement; const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; try { localStorage.setItem('omnex-theme', next); } catch {} };
    if ('startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply); else apply();
  };
  return (
    <button type="button" onClick={flip} aria-label={tr(ui.theme, locale)} className="grid size-11 place-items-center rounded-lg text-soft hover:text-ink">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10 2.8a7.2 7.2 0 0 1 0 14.4Z" fill="currentColor" /></svg>
    </button>
  );
}

export function Header({ locale }: { locale: Locale }) {
  const reduced = useReduced(); const path = usePathname() ?? `/${locale}`; const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null);
  const other: Locale = locale === 'en' ? 'ar' : 'en'; const swap = path.replace(/^\/(en|ar)/, `/${other}`);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    addEventListener('keydown', k); document.body.style.overflow = 'hidden'; return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-accent-fill focus:p-3 focus:text-white">{tr(ui.skip, locale)}</a>
      <div className="float pointer-events-auto relative z-10 flex h-16 w-full items-center gap-1 rounded-2xl ps-4 pe-2 lg:w-auto">
        <Link href={`/${locale}`} aria-label="OMNEX Gulf Solutions" className="me-auto flex lg:me-4 items-center py-2"><Wordmark /></Link>
        <nav className="hidden items-center lg:flex" aria-label={tr(ui.menu, locale)}>
          {nav.map(([h, t]) => { const on = path.startsWith(`/${locale}${h}`); return <Link key={h} href={`/${locale}${h}`} aria-current={on ? 'page' : undefined} className={`flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${on ? 'bg-raised' : 'text-soft hover:text-ink'}`}>{tr(t, locale)}</Link>; })}
        </nav>
        <Link href={swap} hrefLang={other} lang={other} className="grid h-11 min-w-11 place-items-center px-2 text-base hover:text-accent-text">{other === 'ar' ? 'عربي' : 'EN'}</Link>
        <ThemeButton locale={locale} />
        <Link href={`/${locale}/quote`} className="btn btn-pri ms-1 !hidden !min-h-11 !rounded-lg !text-sm sm:!inline-flex">{tr(ui.quote, locale)}</Link>
        <button ref={btn} type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={tr(open ? ui.close : ui.menu, locale)} onClick={() => setOpen(!open)} className="grid size-12 place-items-center rounded-lg lg:hidden"><span aria-hidden className="relative block h-3 w-6"><span className={`absolute inset-x-0 top-0 h-0.5 bg-current transition-transform duration-500 ${open ? 'translate-y-[5px] rotate-45' : ''}`} /><span className={`absolute inset-x-0 bottom-0 h-0.5 bg-current transition-transform duration-500 ${open ? '-translate-y-[5px] -rotate-45' : ''}`} /></span></button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label={tr(ui.menu, locale)} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="pointer-events-auto fixed inset-0 h-svh overflow-y-auto bg-bg px-6 pb-8 pt-24 lg:hidden">
            {[...nav, ['/contact', ui.contact] as const].map(([h, t], i) => <motion.div key={h} initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.06, 0.4) }}><Link href={`/${locale}${h}`} className="block py-3 text-3xl font-semibold">{tr(t, locale)}</Link></motion.div>)}
            <Link href={`/${locale}/quote`} className="btn btn-pri mt-6 w-full">{tr(ui.quote, locale)}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
