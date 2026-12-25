import 'server-only';
import type { Ai, D1Database, R2Bucket, SendEmail } from '@cloudflare/workers-types';
import { getCloudflareContext } from '@opennextjs/cloudflare';
/** What wrangler.jsonc gives the Worker. Null anywhere else, so the Vercel and local builds keep using Postgres. */
export type Bindings = { DB?: D1Database; FILES?: R2Bucket; EMAIL?: SendEmail; AI?: Ai; HYPERDRIVE?: { connectionString: string } };
export const onCloudflare = process.env.OMNEX_HOST === 'cloudflare';
export const bindings = (): Bindings | null => (process.env.OMNEX_HOST === 'cloudflare' ? (getCloudflareContext().env as Bindings) : null);
