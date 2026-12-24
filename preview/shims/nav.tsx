import { useSyncExternalStore } from 'react';
/** Preview router. Pages live at plain hashes such as #en-parts; the query stays in memory. */
let query = ''; const subs = new Set<() => void>();
export const toHash = (p: string) => '#' + p.replace(/^\//, '').split('?')[0].replace(/\//g, '-');
const read = () => { const h = location.hash.slice(1); const m = /^(en|ar)(?:-(.*))?$/.exec(h); if (!m) return last; const r = m[2] ?? ''; const g = /^(divisions|services|legal)-(.+)$/.exec(r); return (last = `/${m[1]}${g ? `/${g[1]}/${g[2]}` : r ? `/${r}` : ''}`); }; let last = '/en';
addEventListener('hashchange', () => { subs.forEach((f) => f()); });
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function go(href: string) { query = href.split('?')[1]?.split('#')[0] ?? ''; const h = toHash(href); if (h === location.hash) subs.forEach((f) => f()); else location.hash = h; }
export const usePathname = () => useSyncExternalStore(sub, read); let cache: [string, URLSearchParams] = ['', new URLSearchParams()];
export const useSearchParams = () => useSyncExternalStore(sub, () => (cache[0] === query ? cache[1] : (cache = [query, new URLSearchParams(query)])[1]));
export const notFound = () => null; export const redirect = () => {};
export const useRouter = () => ({ push: go });
