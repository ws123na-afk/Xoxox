import 'server-only';
import { bindings } from '@/lib/cloudflare';
import type { Q } from '@/lib/db';

const COLS = ['no', 'id', 'reference', 'created_at', 'kind', 'name', 'email', 'company', 'phone', 'country', 'category', 'make', 'model', 'part_number', 'vin', 'quantity', 'message', 'locale'] as const;
type Row = Record<(typeof COLS)[number], string | number | null>;
type File = { name: string; mime: string; size: number; path: string; enquiry_id: string };
const BATCH = 50;

/**
 * On Cloudflare the public form saves to D1. This copies requests the dashboard has not seen yet into Postgres, so status,
 * owner, notes and quotations work as before. D1 is only read. Returns false when D1 could not be read, so the page can say so.
 */
export async function syncRequests(q: Q): Promise<boolean> {
  const db = bindings()?.DB; if (!db) return true;
  try {
    for (let round = 0; round < 10; round++) {
      const [{ upto }] = await q<{ upto: string }>('select app.imported_upto()::text upto');
      const rows = (await db.prepare(`select ${COLS.join(', ')} from enquiries where no > ? and reference is not null order by no limit ${BATCH}`).bind(Number(upto)).all<Row>()).results;
      if (!rows.length) return true;
      const ids = rows.map((r) => String(r.id));
      const files = (await db.prepare(`select name, mime, size, path, enquiry_id from files where enquiry_id in (${ids.map(() => '?').join(', ')})`).bind(...ids).all<File>()).results;
      for (const r of rows) await q('select app.import_enquiry($1::jsonb, $2::jsonb)', [JSON.stringify(r), JSON.stringify(files.filter((f) => f.enquiry_id === r.id).map(({ name, mime, size, path }) => ({ name, mime, size, path })))]);
      if (rows.length < BATCH) return true;
    }
    return true;
  } catch (e) { console.error('Website requests could not be copied from D1', e); return false; }
}
