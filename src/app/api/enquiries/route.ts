import { NextResponse, type NextRequest } from 'next/server';
import { company } from '@/content/site';
import { readCapped } from '@/lib/body';
import { isLocal } from '@/lib/db';
import { networkHash } from '@/lib/network';
import { trustedOrigin } from '@/lib/origin';
import { overLimit, saveRequest } from '@/lib/requests';
import { enquirySchema } from '@/lib/enquiry-schema';
import { MAX_BYTES, MAX_FILES, sniff } from '@/lib/enquiry';
import { drop, put } from '@/lib/storage';
import { notifyEnquiry } from '@/lib/mail';
export const runtime = 'nodejs';
const no = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  if (!trustedOrigin(req.headers.get('origin'), company.url, isLocal || process.env.NODE_ENV === 'development')) return new NextResponse(null, { status: 403 });
  let fd: FormData; try { const raw = await readCapped(req, MAX_BYTES + 200_000); if (!raw) return no(413, 'size'); fd = await new Response(raw, { headers: { 'content-type': req.headers.get('content-type') ?? '' } }).formData(); } catch { return no(400, 'form'); }
  if (fd.get('website')) return NextResponse.json({ reference: 'OMX' }); // honeypot: look successful, store nothing
  const p = enquirySchema.safeParse(Object.fromEntries([...fd].filter(([, v]) => typeof v === 'string'))); if (!p.success) return no(422, 'fields');
  const raw = (fd.getAll('files').filter((f) => typeof f !== 'string') as File[]).filter((f) => f.size); if (raw.length > MAX_FILES || raw.reduce((s, f) => s + f.size, 0) > MAX_BYTES) return no(422, 'files');
  const files = await Promise.all(raw.map(async (f) => { const b = new Uint8Array(await f.arrayBuffer()); return { b, mime: sniff(b), name: f.name.replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 120), size: f.size }; })); if (files.some((f) => !f.mime)) return no(422, 'files');
  const hash = networkHash(req.headers); if (!hash) return no(500, 'save');
  const e = p.data; const keys: string[] = [];
  try {
    if (await overLimit(hash)) return no(429, 'rate');
    for (const f of files) keys.push(await put(f.b, f.mime!));
    const reference = await saveRequest(e, hash, files.map((f, i) => ({ name: f.name, mime: f.mime!, size: f.size, path: keys[i] })));
    await notifyEnquiry(reference, e.kind).catch((x) => console.error('mail', x)); return NextResponse.json({ reference }, { status: 201 });
  } catch (x) { console.error('enquiry', x); await Promise.all(keys.map(drop)); return /\brate\b/.test(String((x as Error)?.message)) ? no(429, 'rate') : no(500, 'save'); }
}
