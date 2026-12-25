'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ui } from '@/content/site';
import { areas, inArea } from '@/content/services';
import { tr, type Locale } from '@/lib/i18n';
import { useReduced } from './hooks';
import { ArrowRight, Globe, CaretDown } from '@phosphor-icons/react/dist/ssr';
import { Wordmark } from './Mark';

const EASE = [0.22, 1, 0.36, 1] as const;
const nav = [['/parts', ui.parts], ['/software', ui.software], ['/industries', ui.industries], ['/partners', ui.partners], ['/about', ui.about]] as const;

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
  const reduced = useReduced(); const path = usePathname() ?? `/${locale}`; const [open, setOpen] = useState(false); const [over, setOver] = useState(true); const [tone, setTone] = useState(path.length < 4 ? 'light' : 'dark'); const [mega, setMega] = useState(false); const btn = useRef<HTMLButtonElement>(null); const trig = useRef<HTMLButtonElement>(null); const bar = useRef<HTMLElement>(null);
  const inside = path.startsWith(`/${locale}/divisions`) || path.startsWith(`/${locale}/services`);
  const other: Locale = locale === 'en' ? 'ar' : 'en'; const swap = path.replace(/^\/(en|ar)/, `/${other}`);
  useEffect(() => { setOpen(false); setMega(false); }, [path]);
  useEffect(() => { // clear while it sits on the opening of a page; the film reports its own tone
    const film = document.querySelector('.film, main > header.night'); setTone(film?.matches('.film') ? 'light' : film?.matches('.hero-photo') ? 'dark' : 'edge'); if (!film) { setOver(false); return; } const paint = (e: Event) => setTone((e as CustomEvent<string>).detail); addEventListener('omnex:film', paint);
    // solid again as soon as words start to pass under it: when the film lets go, or on the first scroll elsewhere
    const look = () => setOver(film.matches('.film[data-live]') ? film.getBoundingClientRect().bottom > innerHeight - 8 : scrollY < 24); look(); addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); return () => { removeEventListener('scroll', look); removeEventListener('resize', look); removeEventListener('omnex:film', paint); };
  }, [path]);
  useEffect(() => { // closes on Escape, on a press outside, and when focus moves on
    if (!mega) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMega(false); trig.current?.focus(); } }; const out = (e: Event) => { if (!bar.current?.contains(e.target as Node)) setMega(false); };
    addEventListener('keydown', k); addEventListener('pointerdown', out); addEventListener('focusin', out); return () => { removeEventListener('keydown', k); removeEventListener('pointerdown', out); removeEventListener('focusin', out); };
  }, [mega]);
  useEffect(() => {
    if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    addEventListener('keydown', k); document.body.style.overflow = 'hidden'; const page = document.querySelectorAll('main, footer, .anum'); page.forEach((n) => n.toggleAttribute('inert', true));
    const m = matchMedia('(min-width: 1024px)'), shut = () => { if (m.matches) setOpen(false); }; m.addEventListener('change', shut); // the menu button is gone after turning a tablet
    return () => { removeEventListener('keydown', k); m.removeEventListener('change', shut); page.forEach((n) => n.removeAttribute('inert')); document.body.style.overflow = ''; };
  }, [open]);
  return (
    <header className={`mast fixed inset-x-0 top-0 z-50 ${over && tone !== 'light' ? 'night' : ''}`} data-tone={tone} data-over={(over && !open) || undefined}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-accent-fill focus:p-3 focus:text-white">{tr(ui.skip, locale)}</a>
      <div className="shell relative z-10 flex items-center gap-1">
        <Link href={`/${locale}`} aria-label="OMNEX Gulf Solutions" className="brand me-auto flex items-center py-2"><Wordmark /></Link>
        <nav className="hidden items-center lg:flex me-auto" ref={bar} aria-label={tr(ui.menu, locale)} onClick={(e) => { if ((e.target as Element).closest('a')) setMega(false); }}>
          <button ref={trig} type="button" aria-expanded={mega} aria-controls="activities-menu" onClick={() => setMega(!mega)} data-on={mega || inside || undefined} className={`nav-item flex h-11 items-center gap-1.5 px-3 text-sm font-medium ${mega || inside ? 'text-accent-text' : ''}`}>{tr(ui.activities, locale)}<CaretDown size={14} weight="bold" className={`transition-transform duration-500 ${mega ? 'rotate-180' : ''}`} aria-hidden /></button>
          {mega && <div id="activities-menu" data-lenis-prevent className="mega-menu"><div className="shell grid !items-start gap-x-12 py-10 lg:grid-cols-[1fr_1fr_1.7fr_1fr]">
            {areas.map((g) => <div key={g.id}><p className="border-b border-line-strong pb-3 text-sm text-soft">{tr(g.t, locale)}</p><ul className={g.id === 'systems' ? 'grid grid-cols-2 gap-x-8' : ''}>{inArea(g.id).map((s) => <li key={s.slug}><Link aria-current={path === `/${locale}/services/${s.slug}` ? 'page' : undefined} className="flex min-h-12 items-center py-2 text-base leading-snug" href={`/${locale}/services/${s.slug}`}><span>{tr(s.t, locale)}</span><ArrowRight size={18} aria-hidden /></Link></li>)}</ul></div>)}
            <div className="mt-6 flex gap-8 border-t border-line pt-4 text-sm lg:col-span-4"><Link className="flex min-h-11 items-center underline underline-offset-4" href={`/${locale}/services`}>{tr(ui.all, locale)}</Link><Link className="flex min-h-11 items-center underline underline-offset-4" href={`/${locale}/quote?kind=general`}>{tr(ui.unsure, locale)}</Link></div>
          </div></div>}
          {nav.map(([h, t]) => { const on = path.startsWith(`/${locale}${h}`); return <Link key={h} href={`/${locale}${h}`} aria-current={on ? 'page' : undefined} data-on={on || undefined} className="nav-item flex h-11 items-center px-3 text-sm font-medium">{tr(t, locale)}</Link>; })}
        </nav>
        <Link href={swap} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); dispatchEvent(new Event('omnex:language')); location.assign(swap + location.search + location.hash); }} hrefLang={other} lang={other} className="flex items-center gap-2 h-11 min-w-11 place-items-center px-2 text-base hover:text-accent-text"><Globe size={19}/>{other === 'ar' ? 'عربي' : 'EN'}</Link>
        <ThemeButton locale={locale} />
        <Link href={`/${locale}/quote`} className="btn btn-pri ms-1 !hidden !min-h-11 !text-sm sm:!inline-flex">{tr(ui.quote, locale)}</Link>
        <button ref={btn} type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={tr(open ? ui.close : ui.menu, locale)} onClick={() => setOpen(!open)} className="grid size-12 place-items-center rounded-lg lg:hidden"><span aria-hidden className="relative block h-3 w-6"><span className={`absolute inset-x-0 top-0 h-0.5 bg-current transition-transform duration-500 ${open ? 'translate-y-[5px] rotate-45' : ''}`} /><span className={`absolute inset-x-0 bottom-0 h-0.5 bg-current transition-transform duration-500 ${open ? '-translate-y-[5px] -rotate-45' : ''}`} /></span></button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" data-lenis-prevent onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false); }} aria-label={tr(ui.menu, locale)} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="pointer-events-auto fixed inset-x-0 top-[68px] h-[calc(100svh-68px)] overflow-y-auto bg-bg px-6 pb-8 pt-6 md:top-[82px] md:h-[calc(100svh-82px)] lg:hidden">
            <Link className="mb-4 flex min-h-12 items-center justify-between gap-4 text-2xl font-semibold" href={`/${locale}/services`}>{tr(ui.all, locale)}<ArrowRight size={22} className="rtl:-scale-x-100" aria-hidden /></Link>
            {areas.map((g) => <div key={g.id} className="mb-6"><p className="border-b border-line-strong pb-2 text-soft">{tr(g.t, locale)}</p><ul>{inArea(g.id).map((s) => <li key={s.slug}><Link className="flex min-h-11 items-center text-lg font-semibold" href={`/${locale}/services/${s.slug}`}>{tr(s.t, locale)}</Link></li>)}</ul></div>)}
            <div className="border-b border-line-strong" />
            {[...nav, ['/contact', ui.contact] as const].map(([h, t], i) => <motion.div key={h} initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.06, 0.4) }}><Link href={`/${locale}${h}`} className="block py-2 text-xl font-semibold">{tr(t, locale)}</Link></motion.div>)}
            <Link href={`/${locale}/quote`} className="btn btn-pri mt-6 w-full">{tr(ui.quote, locale)}</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
