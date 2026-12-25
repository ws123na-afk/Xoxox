import type { NextConfig } from 'next';
import { canonicalRedirects } from './src/lib/canonical';

/** Everything the site loads comes from its own address. Inline scripts stay allowed because the static pages cannot carry a nonce. */
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const security = [
  ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy', value: csp }] : []),
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_SITE_URL: site },
  outputFileTracingExcludes: { '/*': ['./.data/**', './private/**', './.env*'] },
  serverExternalPackages: ['@electric-sql/pglite', 'postgres'],
  experimental: { globalNotFound: true, serverActions: { bodySizeLimit: '12mb' } },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/dashboard/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
    ];
  },
  async redirects() {
    return [...canonicalRedirects(site), { source: '/', destination: '/en', permanent: false }, { source: '/:locale(en|ar)/divisions', destination: '/:locale/services', permanent: true }]; // the overview moved; division pages stay
  },
};
export default config;
