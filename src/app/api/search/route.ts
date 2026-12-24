import { NextResponse, type NextRequest } from 'next/server';
import { bindings } from '@/lib/cloudflare';
import { tx } from '@/lib/db';
export const runtime = 'nodejs';
export async function GET(req: NextRequest) {
  const s = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 60); const n = s.replace(/[^\p{L}\p{N}]/gu, ''); if (n.length < 3) return NextResponse.json({ items: [] });
  try {
    const db = bindings()?.DB; const like = s.replace(/[%_\\]/g, '\\$&');
    if (db) return NextResponse.json({ items: (await db.prepare("select id, name, oem_number, manufacturer, grade, fits, spec from products where published = 1 and (replace(replace(replace(replace(oem_number, ' ', ''), '-', ''), '.', ''), '/', '') like ? || '%' or name like '%' || ? || '%' escape '\\') order by oem_number limit 20").bind(n, like).all()).results });
    const items = await tx('anon', (q) => q("select id, name, oem_number, manufacturer, grade, fits, spec from public.catalogue where regexp_replace(oem_number, '[^[:alnum:]]', '', 'g') ilike $1 || '%' or name ilike '%' || $2 || '%' order by oem_number limit 20", [n, like])); return NextResponse.json({ items }); }
  catch (e) { console.error('search', e); return NextResponse.json({ error: 'search' }, { status: 503 }); }
}
