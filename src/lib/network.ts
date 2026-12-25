import 'server-only';
import { createHmac } from 'node:crypto';
import { onCloudflare } from './cloudflare';
/** A scrambled form of the visitor's network address, for limits only. Null when the salt is missing on Cloudflare.
 *  Cloudflare sets cf-connecting-ip itself; elsewhere a visitor could forge it, so it is read only there. */
export function networkHash(h: Headers): string | null {
  const ip = ((onCloudflare ? h.get('cf-connecting-ip') : null) ?? h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim();
  const salt = process.env.IP_HASH_SALT ?? (onCloudflare ? '' : 'local'); if (!salt) { console.error('IP_HASH_SALT is not set'); return null; }
  return createHmac('sha256', salt).update(ip).digest('hex');
}
