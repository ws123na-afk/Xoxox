import type { AnchorHTMLAttributes, Ref } from 'react'; import { go, toHash } from './nav';
export default function Link({ href, onClick, ref, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; ref?: Ref<HTMLAnchorElement> }) { return <a ref={ref} href={toHash(href)} onClick={(e) => { onClick?.(e); if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(href); }} {...p} />; }
