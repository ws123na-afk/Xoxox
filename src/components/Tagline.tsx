'use client';
import { Fragment, useEffect, useRef } from 'react';
/** Large line whose words reach full colour one at a time as they cross a trigger line. Full colour at once without script or with reduced motion. */
export function Tagline({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const words = [...el.querySelectorAll('span')]; let raf = 0;
    const run = () => { raf = 0; const r = el.getBoundingClientRect(); const t = (innerHeight * 0.85 - r.top) / (innerHeight * 0.45 + r.height * 0.5); const n = Math.ceil(t * words.length); words.forEach((w, i) => w.classList.toggle('dim', i >= n)); el.closest<HTMLElement>('.band')?.style.setProperty('--t', String(Math.min(Math.max(t, 0), 1))); };
    const on = () => { raf ||= requestAnimationFrame(run); }; run(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on); words.forEach((w) => w.classList.remove('dim')); };
  }, [text]);
  return <p ref={ref} className="tagline mx-auto max-w-[20ch] text-center">{text.split(' ').map((w, i, all) => <Fragment key={i}><span>{w} </span>{w.endsWith('.') && i < all.length - 1 && <br />}</Fragment>)}</p>;
}
