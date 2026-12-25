/** One public address: www, the temporary workers.dev address and plain http all forward to the configured site. Empty for local and http sites. */
export function canonicalRedirects(site: string) {
  const u = new URL(site); if (u.protocol !== 'https:' || u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.vercel.app')) return [];
  const exact = (h: string) => h.replace(/[.]/g, '\\.'); const to = { source: '/:path*', destination: `${u.origin}/:path*` };
  return [
    { ...to, has: [{ type: 'host' as const, value: exact(`www.${u.hostname}`) }], permanent: true },
    { ...to, has: [{ type: 'host' as const, value: '.+\\.workers\\.dev' }], permanent: false },
    { ...to, has: [{ type: 'host' as const, value: exact(u.hostname) }, { type: 'header' as const, key: 'x-forwarded-proto', value: 'http' }], permanent: true },
  ];
}
