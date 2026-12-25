'use client';
import { useSyncExternalStore } from 'react';

const sub = (q: string) => (cb: () => void) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
export const useMedia = (q: string) => useSyncExternalStore(sub(q), () => matchMedia(q).matches, () => false);
export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)');

/** True while a keyboard user is on something inside `el` that a mouse passing by must not take away. */
export const keyboardInside = (el?: Element | null) => !!el?.querySelector('.wants-list :focus-visible, .want-out :focus-visible, .gate-in :focus-visible');

/** After something above `el` has closed, bring it back if its top went under the header. */
export function keepInView(el: Element | null | undefined, media: string, after: number) {
  const id = setTimeout(() => { if (el && matchMedia(media).matches && el.getBoundingClientRect().top < 72) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, after);
  return () => clearTimeout(id);
}
