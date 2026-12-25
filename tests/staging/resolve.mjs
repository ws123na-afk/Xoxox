const map = { 'server-only': 'stubs/empty.mjs', 'next/cache': 'stubs/next-cache.mjs', 'next/navigation': 'stubs/next-nav.mjs', '@opennextjs/cloudflare': 'stubs/opennext.mjs', '@/lib/auth': 'stubs/auth.mts' };
const stub = (f) => ({ url: new URL(f, import.meta.url).href, shortCircuit: true });
export async function resolve(spec, ctx, next) {
  if (map[spec]) return stub(map[spec]);
  const r = await next(spec, ctx);
  if (r.url.endsWith('/src/lib/auth.ts')) return stub(map['@/lib/auth']);
  return r;
}
