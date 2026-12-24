import { createHmac } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { onCloudflare } from '@/lib/cloudflare';
import { overLimit, saveRequest } from '@/lib/requests';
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
  const ip = ((onCloudflare ? req.headers.get('cf-connecting-ip') : null) ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim(); const salt = process.env.IP_HASH_SALT ?? (onCloudflare ? '' : 'local'); if (!salt) { console.error('IP_HASH_SALT is not set'); return no(500, 'save'); }
  const hash = createHmac('sha256', salt).update(ip).digest('hex');
  const e = p.data; const keys: string[] = [];
  try {
    if (await overLimit(hash)) return no(429, 'rate');
    for (const f of files) keys.push(await put(f.b, f.mime!));
    const reference = await saveRequest(e, hash, files.map((f, i) => ({ name: f.name, mime: f.mime!, size: f.size, path: keys[i] })));
    await notifyEnquiry(reference, e.kind).catch((x) => console.error('mail', x)); return NextResponse.json({ reference }, { status: 201 });
  } catch (x) { console.error('enquiry', x); await Promise.all(keys.map(drop)); return /\brate\b/.test(String((x as Error)?.message)) ? no(429, 'rate') : no(500, 'save'); }
}
