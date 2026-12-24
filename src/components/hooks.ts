'use client';
import { useSyncExternalStore } from 'react';

const sub = (q: string) => (cb: () => void) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
export const useMedia = (q: string) => useSyncExternalStore(sub(q), () => matchMedia(q).matches, () => false);
export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)');
