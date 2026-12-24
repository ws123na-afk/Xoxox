'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useReduced } from './hooks';

/** Inertial scrolling on pointer devices, synced to ScrollTrigger. Touch keeps the native feel. */
export function SmoothScroll() {
  const reduced = useReduced();
  useEffect(() => {
    document.documentElement.classList.add('js');
    gsap.registerPlugin(ScrollTrigger);
    if (reduced || matchMedia('(pointer: coarse)').matches) return;
    const lenis = new Lenis({ lerp: 0.11, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, [reduced]);
  return null;
}

/** Lifts a section into place once, the first time it scrolls into view. A section that holds ruled rows brings its heading and rows in one after another instead. Content is visible without script, and stays put under reduced motion. */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rows = el.querySelectorAll('li.border-b, dl > div, tbody > tr'); const items = [...(rows.length > 2 ? el.querySelectorAll<HTMLElement>('h2, li.border-b, dl > div, tbody > tr') : [el])].filter((n) => n.getBoundingClientRect().top >= innerHeight);
    const show = (n: HTMLElement, i: number) => { n.style.setProperty('--late', `${Math.min(i, 6) * 0.06}s`); n.classList.add('rv'); n.classList.remove('rv-wait'); io.unobserve(n); };
    const io = new IntersectionObserver((all) => all.filter((e) => e.isIntersecting || e.boundingClientRect.top < 0).forEach((e, i) => show(e.target as HTMLElement, i)), { rootMargin: '0px 0px -8% 0px' });
    items.forEach((n) => { n.classList.add('rv-wait'); io.observe(n); }); const all = () => items.forEach((n) => show(n, 0)); el.addEventListener('focusin', all, { once: true });
    return () => { io.disconnect(); el.removeEventListener('focusin', all); items.forEach((n) => n.classList.remove('rv-wait')); };
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Parts two halves, like the logo, when the visitor moves to another page. Decorative: skipped on first load and under reduced motion. */
export function Curtain() {
  const path = usePathname(); const [seen, setSeen] = useState(path); const [n, setN] = useState(0);
  if (path !== seen) { setSeen(path); setN(n + 1); }
  return n ? <div key={n} aria-hidden className="curtain"><i /><i /></div> : null;
}
