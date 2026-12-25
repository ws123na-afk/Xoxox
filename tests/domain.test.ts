import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalRedirects } from '../src/lib/canonical';
import { readCapped } from '../src/lib/body';
import { socialLinks } from '../src/content/social';

test('one public address: www, workers.dev and http forward to it, lookalikes and the site itself do not', () => {
  const r = canonicalRedirects('https://omnex.example'); const full = (v: string, h: string) => new RegExp(`^${v}$`).test(h);
  const host = (i: number) => r[i].has.find((x) => x.type === 'host')!.value!;
  assert.ok(r.every((x) => x.destination === 'https://omnex.example/:path*'));
  assert.ok(full(host(0), 'www.omnex.example')); assert.ok(!full(host(0), 'wwwxomnex.example'));
  assert.ok(full(host(1), 'site.account.workers.dev')); assert.ok(!full(host(1), 'omnex.example'));
  assert.ok(full(host(2), 'omnex.example')); assert.deepEqual(r[2].has[1], { type: 'header', key: 'x-forwarded-proto', value: 'http' });
  for (const s of ['http://localhost:3000', 'https://a.b.workers.dev', 'https://a.vercel.app']) assert.deepEqual(canonicalRedirects(s), []);
});
test('a body over the limit is refused even without a length, and one at the limit is kept whole', async () => {
  const send = (n: number) => new Request('https://omnex.example', { method: 'POST', duplex: 'half', body: new ReadableStream({ start(c) { for (let i = 0; i < n; i++) c.enqueue(new Uint8Array([i, i])); c.close(); } }) } as RequestInit);
  assert.equal(await readCapped(send(6), 10), null); assert.deepEqual([...(await readCapped(send(5), 10))!], [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal((await readCapped(new Request('https://omnex.example'), 10))!.length, 0);
  assert.equal(await readCapped(new Request('https://omnex.example', { method: 'POST', body: 'x', headers: { 'content-length': '99' } }), 10), null);
});
test('only secure profile links on known networks are shown', () => {
  assert.deepEqual(socialLinks(''), []);
  assert.deepEqual(socialLinks('https://www.instagram.com/a, https://ae.linkedin.com/company/a,https://x.com/a').map((s) => s.id), ['instagram', 'linkedin', 'x']);
  for (const bad of ['http://instagram.com/a', 'https://instagram.com/', 'https://instagram.com.evil.com/a', 'https://evil.com/instagram.com', 'javascript:alert(1)', 'https://user@x.com/a', '@omnex']) assert.deepEqual(socialLinks(bad), [], bad);
  assert.equal(socialLinks('https://x.com/a,https://twitter.com/b').length, 1);
});
