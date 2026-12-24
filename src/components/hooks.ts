'use client';
import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const sub = (q: string) => (cb: () => void) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
export const useMedia = (q: string) => useSyncExternalStore(sub(q), () => matchMedia(q).matches, () => false);
export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)');

export function useInView(ref: RefObject<Element | null>, margin = '200px', once = false) {
  const [v, set] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { set(e.isIntersecting); if (e.isIntersecting && once) io.disconnect(); }, { rootMargin: margin });
    io.observe(el); return () => io.disconnect();
  }, [ref, margin, once]);
  return v;
}
const themeSub = (cb: () => void) => { const o = new MutationObserver(cb); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect(); };
export const useLight = () => useSyncExternalStore(themeSub, () => document.documentElement.dataset.theme !== 'dark', () => true);
export function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
