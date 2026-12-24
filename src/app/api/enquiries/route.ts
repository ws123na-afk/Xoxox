import { createHmac } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { tx } from '@/lib/db';
import { enquirySchema } from '@/lib/enquiry-schema';
import { MAX_BYTES, MAX_FILES, sniff } from '@/lib/enquiry';
import { drop, put } from '@/lib/storage';
import { notifyEnquiry } from '@/lib/mail';
export const runtime = 'nodejs';
const no = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin'); if (origin && new URL(origin).host !== req.headers.get('host')) return no(403, 'origin');
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES + 200_000) return no(413, 'size');
  let fd: FormData; try { fd = await req.formData(); } catch { return no(400, 'form'); }
  if (fd.get('website')) return NextResponse.json({ reference: 'OMX' }); // honeypot: look successful, store nothing
  const p = enquirySchema.safeParse(Object.fromEntries([...fd].filter(([, v]) => typeof v === 'string'))); if (!p.success) return no(422, 'fields');
  const raw = (fd.getAll('files').filter((f) => typeof f !== 'string') as File[]).filter((f) => f.size); if (raw.length > MAX_FILES || raw.reduce((s, f) => s + f.size, 0) > MAX_BYTES) return no(422, 'files');
  const files = await Promise.all(raw.map(async (f) => { const b = new Uint8Array(await f.arrayBuffer()); return { b, mime: sniff(b), name: f.name.replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 120), size: f.size }; })); if (files.some((f) => !f.mime)) return no(422, 'files');
  // Cloudflare sets cf-connecting-ip itself; elsewhere a visitor could forge it, so it is read only there.
  const ip = ((process.env.OMNEX_HOST === 'cloudflare' ? req.headers.get('cf-connecting-ip') : null) ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim(); const salt = process.env.IP_HASH_SALT ?? 'local'; const hash = createHmac('sha256', salt).update(ip).digest('hex');
  const e = p.data; const keys: string[] = [];
  try {
    const [{ n }] = await tx('system', (q) => q<{ n: number }>("select count(*)::int n from public.enquiries where ip_hash=$1 and created_at > now() - interval '1 hour'", [hash])); if (n >= 6) return no(429, 'rate');
    for (const f of files) keys.push(await put(f.b, f.mime!));
    const reference = await tx('system', async (q) => {
      const c = ['kind', 'name', 'email', 'company', 'phone', 'country', 'category', 'make', 'model', 'part_number', 'vin', 'quantity', 'message', 'locale'] as const;
      const [row] = await q<{ id: string; reference: string }>(`insert into public.enquiries (${c.join(',')}, ip_hash) values (${c.map((_, i) => `$${i + 1}`).join(',')}, $${c.length + 1}) returning id, reference`, [...c.map((k) => e[k] || null), hash]);
      for (const [i, f] of files.entries()) await q("insert into public.files (name, mime, size, path, folder, enquiry_id) values ($1,$2,$3,$4,'enquiry',$5)", [f.name, f.mime, f.size, keys[i], row.id]); return row.reference;
    });
    await notifyEnquiry(reference, e.kind).catch((x) => console.error('mail', x)); return NextResponse.json({ reference }, { status: 201 });
  } catch (x) { console.error('enquiry', x); await Promise.all(keys.map(drop)); return no(500, 'save'); }
}
