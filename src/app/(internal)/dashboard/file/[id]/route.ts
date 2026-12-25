import { currentMember } from '@/lib/auth'; import { tx } from '@/lib/db'; import { get } from '@/lib/storage'; import { prepareRequests } from '../../requests-sync';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const m = await currentMember(); const { id } = await params; if (!m || !/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  if (!(await prepareRequests())) return new Response('Erasures could not be checked. Try again shortly.', { status: 503, headers: { 'Cache-Control': 'no-store' } }); // a restored copy is never served unchecked
  const [f] = await tx({ user: m.user }, (q) => q<{ name: string; mime: string; path: string }>('select f.name, f.mime, f.path from files f left join enquiries e on e.id = f.enquiry_id where f.id=$1 and e.erased_at is null', [id])); if (!f) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(await get(f.path)), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
}
