import { test } from 'node:test';
import assert from 'node:assert/strict';
import { areas, services } from '../src/content/services';
import { guides, guideFor } from '../src/content/guides';
import { seo } from '../src/content/seo';

test('every service belongs to exactly one area', () => assert.deepEqual(areas.flatMap((a) => a.s).sort(), services.map((s) => s.slug).sort()));
test('every open service has its own search title, short and unique in both languages', () => {
  for (const s of services.filter((x) => x.open)) assert.ok(seo[`/services/${s.slug}`], s.slug);
  for (const l of ['en', 'ar'] as const) { const t = Object.values(seo).map((x) => x.t[l]); assert.equal(new Set(t).size, t.length); }
  for (const [k, x] of Object.entries(seo)) for (const l of ['en', 'ar'] as const) { assert.ok(x.t[l].length <= 58, `${k} ${l} title ${x.t[l].length}`); assert.ok(x.d[l].length >= 60 && x.d[l].length <= 170, `${k} ${l} description ${x.d[l].length}`); }
});
test('guides are complete, link to real pages and contain no em dash', () => {
  for (const g of guides) { if (g.to.startsWith('services/')) assert.ok(services.some((s) => `services/${s.slug}` === g.to)); assert.ok(!JSON.stringify(g).includes('\u2014')); for (const p of g.parts) for (const x of [p.h, ...(p.p ? [p.p] : []), ...(p.li ?? [])]) assert.ok(x.en && x.ar); }
  for (const l of Object.values(guideFor)) for (const x of l!) assert.ok(guides.some((g) => g.slug === x));
});
