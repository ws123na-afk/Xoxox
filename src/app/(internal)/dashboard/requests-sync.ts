import 'server-only';
import { bindings } from '@/lib/cloudflare';
import { tx, type Q } from '@/lib/db';

const COLS = ['no', 'id', 'reference', 'created_at', 'kind', 'name', 'email', 'company', 'phone', 'country', 'category', 'make', 'model', 'part_number', 'vin', 'quantity', 'message', 'locale', 'privacy_version', 'erased_at'] as const;
type Row = Record<(typeof COLS)[number], string | number | null>;
type File = { name: string; mime: string; size: number; path: string; enquiry_id: string };
type Consent = { id: number; enquiry_id: string; purpose: string; given: number; notice_version: string; source: string; at: string };
const BATCH = 50;

/**
 * On Cloudflare the public form saves to D1. This copies requests the dashboard has not seen yet into Postgres, so status,
 * owner, notes and quotations work as before. D1 is only read. Returns false when D1 could not be read, so the page can say so.
 */
export async function syncRequests(q: Q): Promise<boolean> {
  const db = bindings()?.DB; if (!db) return true;
  try {
    // Erasures done on the website reach the copy too, including after this database is restored. Only the server can apply them.
    const erased = (await db.prepare('select id from enquiries where erased_at is not null').all<{ id: string }>()).results.map((x) => x.id);
    if (erased.length) await tx('system', (s) => s('select app.apply_erasures($1)', [erased]));
    for (let round = 0; round < 10; round++) {
      const [{ upto }] = await q<{ upto: string }>('select app.imported_upto()::text upto');
      const rows = (await db.prepare(`select ${COLS.join(', ')} from enquiries where no > ? and reference is not null order by no limit ${BATCH}`).bind(Number(upto)).all<Row>()).results;
      if (!rows.length) return true;
      const ids = rows.map((r) => String(r.id));
      const files = (await db.prepare(`select name, mime, size, path, enquiry_id from files where enquiry_id in (${ids.map(() => '?').join(', ')})`).bind(...ids).all<File>()).results;
      const consents = (await db.prepare(`select id, enquiry_id, purpose, given, notice_version, source, at from consents where enquiry_id in (${ids.map(() => '?').join(', ')}) order by id`).bind(...ids).all<Consent>()).results;
      for (const r of rows) {
        const own = r.erased_at ? [] : files.filter((f) => f.enquiry_id === r.id).map(({ name, mime, size, path }) => ({ name, mime, size, path })); // an erased request brings no file names
        await q('select app.import_privacy(app.import_enquiry($1::jsonb, $2::jsonb), $1::jsonb, $3::jsonb)', [JSON.stringify(r), JSON.stringify(own), JSON.stringify(consents.filter((c) => c.enquiry_id === r.id).map((c) => ({ ...c, id: `${c.enquiry_id}-${c.id}` })))]);
      }
      if (rows.length < BATCH) return true;
    }
    return true;
  } catch (e) { console.error('Website requests could not be copied from D1', e); return false; }
}
