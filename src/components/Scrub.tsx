'use client';
import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';

/** Writes how far a block has scrolled into place to `--p` (0 to 1), for the stylesheet to move things with. Without script or with reduced motion `--p` is never set and every rule falls back to its finished state.
 *  `end` is where on the screen the block's top has to arrive, as a share of the height. `pin` measures the scroll through a tall block instead. */
export function Scrub({ children, end = 0.25, pin, onStep, steps = 1, off, ...rest }: { children: ReactNode; end?: number; pin?: boolean; steps?: number; onStep?: (i: number) => void; off?: boolean } & HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null); const step = useRef(onStep); useEffect(() => { step.current = onStep; });
  useEffect(() => {
    const el = ref.current; if (!el || off || matchMedia('(prefers-reduced-motion: reduce)').matches) return; let frame = 0, last = -1;
    const run = () => { frame = 0; const r = el.getBoundingClientRect(), h = innerHeight; const raw = pin ? -r.top / Math.max(r.height - h, 1) : (h - r.top) / (h * (1 - end)); const p = Math.min(Math.max(raw, 0), 1); if (p === last) return; last = p; el.style.setProperty('--p', p.toFixed(4)); step.current?.(Math.min(Math.floor(p * steps), steps - 1)); };
    const ask = () => { frame ||= requestAnimationFrame(run); };
    const io = new IntersectionObserver(([e]) => { ask(); if (e.isIntersecting) addEventListener('scroll', ask, { passive: true }); else removeEventListener('scroll', ask); }, { rootMargin: '20% 0px' }); io.observe(el); addEventListener('resize', ask); run();
    return () => { io.disconnect(); removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(frame); el.style.removeProperty('--p'); };
  }, [end, pin, steps, off]);
  return <div ref={ref} {...rest}>{children}</div>;
}
