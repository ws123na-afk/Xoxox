/** Reads a request body but stops as soon as it passes `max` bytes. Content-Length can be missing or wrong, so it is never relied on alone. */
export async function readCapped(req: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max) return null;
  const parts: Uint8Array[] = []; let size = 0; const r = req.body?.getReader(); if (!r) return new Uint8Array(0);
  for (;;) { const { done, value } = await r.read(); if (done) break; size += value.byteLength; if (size > max) { await r.cancel().catch(() => {}); return null; } parts.push(value); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.byteLength; } return all;
}
