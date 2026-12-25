import 'server-only';
import { cache } from 'react';
import { bindings } from '@/lib/cloudflare';
import { asMember } from '@/lib/auth';
import { tx } from '@/lib/db';
import { onCloudflare } from '@/lib/cloudflare';
import { copyAllowed, ensureErasuresApplied, r2Ledger } from '@/lib/privacy-server';

const COLS = ['no', 'id', 'reference', 'created_at', 'kind', 'name', 'email', 'company', 'phone', 'country', 'category', 'make', 'model', 'part_number', 'vin', 'quantity', 'message', 'locale', 'privacy_version', 'erased_at'] as const;
type Row = Record<(typeof COLS)[number], string | number | null>;
type File = { name: string; mime: string; size: number; path: string; enquiry_id: string };
type Consent = { id: number; enquiry_id: string; purpose: string; given: number; notice_version: string; source: string; at: string };
const BATCH = 50;

/**
 * On Cloudflare the public form saves to D1. This copies requests the dashboard has not seen yet into Postgres, so status,
 * owner, notes and quotations work as before. D1 is only read. Returns false when D1 could not be read, so the page can say so.
 */
export async function syncRequests(copy: boolean): Promise<boolean> {
  const b = bindings(), db = b?.DB; if (!db) return true;
  try {
    // Erasures reach the copy whether or not copying is allowed: done on the website, or recorded in the R2 ledger and brought
    // back by a restore of either database. Only the server can apply them.
    const ledger = b.FILES ? (await r2Ledger(b.FILES).list()).map((e) => e.id) : [];
    const erased = [...new Set([...ledger, ...(await db.prepare('select id from enquiries where erased_at is not null').all<{ id: string }>()).results.map((x) => x.id)])];
    // Sent as JSON text: the hosted driver does not send a JS array as text[] (found on staging), so the list is rebuilt in SQL.
    if (erased.length) await tx('system', (s) => s('select app.apply_erasures(array(select jsonb_array_elements_text($1::text::jsonb)))', [JSON.stringify(erased)]));
    if (!copy) return true;
    for (let round = 0; round < 10; round++) {
      // The request itself is copied as the signed-in member (0007 checks it); its privacy details, consents and any erasure
      // are applied afterwards by the server, once that copy is committed.
      const batch = await asMember(async (q) => {
        const [{ upto }] = await q<{ upto: string }>('select app.imported_upto()::text upto');
        const rows = (await db.prepare(`select ${COLS.join(', ')} from enquiries where no > ? and reference is not null order by no limit ${BATCH}`).bind(Number(upto)).all<Row>()).results;
        if (!rows.length) return { rows, out: [] as [string, Row, Consent[]][] };
        const ids = rows.map((r) => String(r.id)), marks = ids.map(() => '?').join(', ');
        const files = (await db.prepare(`select name, mime, size, path, enquiry_id from files where enquiry_id in (${marks})`).bind(...ids).all<File>()).results;
        const consents = (await db.prepare(`select id, enquiry_id, purpose, given, notice_version, source, at from consents where enquiry_id in (${marks}) order by id`).bind(...ids).all<Consent>()).results;
        const out: [string, Row, Consent[]][] = [];
        for (const r of rows) {
          const own = r.erased_at ? [] : files.filter((f) => f.enquiry_id === r.id).map(({ name, mime, size, path }) => ({ name, mime, size, path })); // an erased request brings no file names
          const [{ e }] = await q<{ e: string }>('select app.import_enquiry($1::text::jsonb, $2::text::jsonb) e', [JSON.stringify(r), JSON.stringify(own)]);
          out.push([e, r, consents.filter((c) => c.enquiry_id === r.id)]);
        }
        return { rows, out };
      });
      if (batch.out.length) await tx('system', async (s) => { for (const [e, r, c] of batch.out) await s('select app.import_privacy($1, $2::text::jsonb, $3::text::jsonb)', [e, JSON.stringify(r), JSON.stringify(c.map((x) => ({ ...x, id: `${x.enquiry_id}-${x.id}` })))]); });
      if (batch.rows.length < BATCH) return true;
    }
    return true;
  } catch (e) { console.error('Website requests could not be copied from D1', e); return false; }
}

/**
 * Run once per page render, and awaited by every page that shows request data before it reads any (a layout renders in parallel
 * with its page, so the layout alone would not be enough). First the R2 erasure ledger is applied again to D1, in case D1 was
 * restored; then to the dashboard copy; then new requests are copied, only if the site allows it and both Supabase approvals are
 * recorded in D1. Returns false when this could not be done, so the page can say so.
 */
export const prepareRequests = cache(async (): Promise<boolean> => {
  if (!onCloudflare) return true;
  try { await ensureErasuresApplied(); return await syncRequests(process.env.OMNEX_COPY_REQUESTS === '1' && await copyAllowed()); }
  catch (e) { console.error('Erasures could not be checked', e); return false; }
});

/** Shown instead of request details when the erasure check could not run: a restored copy must never be read unchecked. */
export const HELD = 'Request details are hidden because erasures could not be checked just now. Reload the page to try again.';
/** Throws, with the message above, unless erasures were checked. For actions and routes that read or change a request. */
export async function requireChecked() { if (!(await prepareRequests())) throw { code: 'P0001', message: HELD }; }
