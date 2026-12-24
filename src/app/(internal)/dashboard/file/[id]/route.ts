import { currentMember } from '@/lib/auth'; import { tx } from '@/lib/db'; import { get } from '@/lib/storage';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const m = await currentMember(); const { id } = await params; if (!m || !/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  const [f] = await tx({ user: m.user }, (q) => q<{ name: string; mime: string; path: string }>('select name, mime, path from files where id=$1', [id])); if (!f) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(await get(f.path)), { headers: { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
}
