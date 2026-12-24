'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useInView, useReduced } from './hooks';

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

/** Draws every .draw path inside once, when it comes into view. */
export function DrawOnView({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null); const seen = useInView(ref, '-60px', true);
  return <div ref={ref} className={`reveal-draw ${seen ? 'in' : ''} ${className}`}>{children}</div>;
}
