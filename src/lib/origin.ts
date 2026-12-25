/** True only when a request comes from our own pages. Scheme, hostname and port must all match the configured site address.
 *  Host and X-Forwarded headers are never consulted, because a caller can write anything in them. `local` also admits this computer, for development. */
export function trustedOrigin(origin: string | null, site: string, local = false) {
  if (!origin) return false;
  try {
    const u = new URL(origin); if (u.origin !== origin) return false;
    return u.origin === new URL(site).origin || (local && u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname));
  } catch { return false; }
}
