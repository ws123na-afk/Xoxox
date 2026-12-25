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
type D1 = NonNullable<NonNullable<ReturnType<typeof bindings>>['DB']>;
// JSON and lists go to Postgres as text and are converted there: postgres.js encodes a string sent to a jsonb parameter a second
// time, and on Hyperdrive (fetch_types off) cannot send arrays. Found in staging, where PGlite had hidden both.

/**
 * On Cloudflare the public form saves to D1. This copies requests the dashboard has not seen yet into Postgres, so status,
 * owner, notes and quotations work as before. D1 is only read. Returns false when D1 could not be read, so the page can say so.
 */
/** The privacy details, consents and any erasure of copied requests. Server role only (0013), once the copies are committed. */
const importPrivacy = (list: [string, Row, Consent[]][]) => tx('system', async (s) => {
  for (const [e, r, c] of list) await s('select app.import_privacy($1, $2::text::jsonb, $3::text::jsonb)', [e, JSON.stringify(r), JSON.stringify(c.map((x) => ({ ...x, id: `${x.enquiry_id}-${x.id}` })))]);
});
/** Erasures reach the copy whether or not copying is allowed: done on the website, or recorded in the R2 ledger and brought back
 * by a restore of either database. Only the server can apply them. Throws when they could not be checked. */
export async function applyErasures() {
  const b = bindings(), db = b?.DB, files = b?.FILES;
  // On Cloudflare both are the record of what was erased: without either, nothing can be checked, so nothing is shown.
  if (!db || !files) throw new Error(`The ${!db ? 'D1' : 'R2'} binding is missing, so erasures cannot be checked`);
  const ledger = (await r2Ledger(files).list()).map((e) => e.id);
  const erased = [...new Set([...ledger, ...(await db.prepare('select id from enquiries where erased_at is not null').all<{ id: string }>()).results.map((x) => x.id)])];
  if (erased.length) await tx('system', (s) => s('select app.apply_erasures(array(select jsonb_array_elements_text($1::text::jsonb)))', [JSON.stringify(erased)]));
}
/** A copy cut off between its two steps left requests without their privacy details: finish them. One whose website record is
 * gone (D1 restored to before it) is marked and looked for again only after a day, so it never holds up the ones after it, and
 * every batch either finishes or marks its copies: what a page load does not reach, the next one does. */
async function finishHalfCopies(db: D1) {
  let missing = 0;
  for (let round = 0; round < 40; round++) {
    const half = await tx('system', (s) => s<{ id: string; source_id: string }>("select id, source_id from public.enquiries where source_id is not null and privacy_imported_at is null and (privacy_missing_at is null or privacy_missing_at < now() - interval '1 day') order by source_no limit $1", [BATCH]));
    if (!half.length) break;
    const ids = half.map((h) => h.source_id), marks = ids.map(() => '?').join(', ');
    const rows = (await db.prepare(`select ${COLS.join(', ')} from enquiries where id in (${marks})`).bind(...ids).all<Row>()).results;
    const consents = (await db.prepare(`select id, enquiry_id, purpose, given, notice_version, source, at from consents where enquiry_id in (${marks}) order by id`).bind(...ids).all<Consent>()).results;
    if (rows.length) await importPrivacy(rows.map((r) => [half.find((h) => h.source_id === r.id)!.id, r, consents.filter((c) => c.enquiry_id === r.id)]));
    const gone = half.filter((h) => !rows.some((r) => r.id === h.source_id)).map((h) => h.id); missing += gone.length;
    if (gone.length) await tx('system', (s) => s('update public.enquiries set privacy_missing_at = now() where id = any(array(select jsonb_array_elements_text($1::text::jsonb)::uuid))', [JSON.stringify(gone)]));
    if (half.length < BATCH) break;
  }
  if (missing) console.warn(`${missing} copied requests have no website record to finish them from`);
}
export async function syncRequests(copy: boolean): Promise<boolean> {
  const b = bindings(), db = b?.DB; if (!db) return true;
  if (!copy) return true; // erasures are applied first, by applyErasures (see prepareRequests)
  try {
    await finishHalfCopies(db);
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
      if (batch.out.length) await importPrivacy(batch.out);
      if (batch.rows.length < BATCH) return true;
    }
    return true;
  } catch (e) { console.error('Website requests could not be copied from D1', e); return false; }
}

/**
 * Run once per page render, and awaited by every page that shows request data before it reads any (a layout renders in parallel
 * with its page, so the layout alone would not be enough). First the R2 erasure ledger is applied again to D1, in case D1 was
 * restored; then to the dashboard copy; then new requests are copied, only if the site allows it and both Supabase approvals are
 * recorded in D1. Says which step could not be done, so the layout can say so; pages call requestDataReady.
 */
export type Prepared = 'ok' | 'copy_failed' | 'erasures_unchecked';
export const prepareRequests = cache(async (): Promise<Prepared> => {
  if (!onCloudflare) return 'ok';
  try { await ensureErasuresApplied(); await applyErasures(); } catch (e) { console.error('Erasures could not be checked', e); return 'erasures_unchecked'; }
  let copied: boolean, copy = false;
  try { copy = process.env.OMNEX_COPY_REQUESTS === '1' && await copyAllowed(); copied = await syncRequests(copy); }
  catch (e) { console.error('Website requests could not be copied from D1', e); copied = false; }
  // The copy read D1 after the check above: an erasure finished in between would otherwise come back with the copied details.
  if (copy) try { await applyErasures(); } catch (e) { console.error('Erasures could not be checked', e); return 'erasures_unchecked'; }
  return copied ? 'ok' : 'copy_failed';
});
/** Awaited by every page and route that shows request data, before it reads any. Fails closed: when erasures could not be
 * checked (D1, R2 or the database is unreachable), nothing is shown, because a restored backup could still hold erased details. */
export async function requestDataReady() {
  if ((await prepareRequests()) === 'erasures_unchecked') throw new Error('Erased requests could not be checked just now, so request data is not shown. Reload the page in a minute.');
}
