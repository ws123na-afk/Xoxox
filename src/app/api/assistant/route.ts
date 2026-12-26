import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { company } from '@/content/site';
import { MAX_Q, MAX_TURNS, reply } from '@/lib/assistant-ai';
import { readCapped } from '@/lib/body';
import { bindings } from '@/lib/cloudflare';
import { isLocal } from '@/lib/db';
import { networkHash } from '@/lib/network';
import { trustedOrigin } from '@/lib/origin';
export const runtime = 'nodejs';
const body = z.object({ q: z.string().trim().min(1).max(MAX_Q), past: z.array(z.object({ q: z.string().max(MAX_Q), a: z.string().max(900) })).max(MAX_TURNS).default([]) });
const empty = (status: number) => new NextResponse(null, { status, headers: { 'cache-control': 'no-store' } });

/** Answers one typed question. Questions and answers are never stored or logged. Any status but 200 makes the panel show the published answer instead. */
export async function POST(req: NextRequest) {
  if (!trustedOrigin(req.headers.get('origin'), company.url, isLocal || process.env.NODE_ENV === 'development')) return empty(403);
  const env = bindings(); if (!env?.AI || !env.DB || process.env.ASSISTANT_AI !== 'on') return empty(503);
  const raw = await readCapped(req, 16_000).catch(() => new Uint8Array(0)); if (!raw) return empty(413);
  const text = new TextDecoder().decode(raw); if (text.length > 8_000) return empty(413);
  let json: unknown; try { json = JSON.parse(text); } catch { return empty(400); }
  const p = body.safeParse(json); if (!p.success) return empty(422);
  const hash = networkHash(req.headers); if (!hash) return empty(503);
  const r = await reply(env.DB, env.AI as unknown as Parameters<typeof reply>[1], hash, p.data.q, p.data.past);
  return r.status === 200 ? NextResponse.json({ a: r.a }, { headers: { 'cache-control': 'no-store' } }) : empty(r.status);
}
