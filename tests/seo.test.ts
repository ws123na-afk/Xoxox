import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { areas, photos, services } from '../src/content/services';
import { guides, guideFor } from '../src/content/guides';
import { seo } from '../src/content/seo';

test('every service belongs to exactly one area', () => assert.deepEqual(areas.flatMap((a) => a.s).sort(), services.map((s) => s.slug).sort()));
test('every open service has its own search title, short and unique in both languages', () => {
  for (const s of services.filter((x) => x.open)) assert.ok(seo[`/services/${s.slug}`], s.slug);
  for (const l of ['en', 'ar'] as const) { const t = Object.values(seo).map((x) => x.t[l]); assert.equal(new Set(t).size, t.length); }
  for (const [k, x] of Object.entries(seo)) for (const l of ['en', 'ar'] as const) { assert.ok(x.t[l].length <= 58, `${k} ${l} title ${x.t[l].length}`); assert.ok(x.d[l].length >= 60 && x.d[l].length <= 170, `${k} ${l} description ${x.d[l].length}`); }
});
test('the services overview replaced the old address, and the old one forwards', async () => {
  const { default: config } = await import('../next.config'); const { default: sitemap } = await import('../src/app/sitemap'); const urls = sitemap().map((x) => x.url);
  assert.ok((await config.redirects!()).some((r) => r.source === '/:locale(en|ar)/divisions' && r.destination === '/:locale/services' && 'permanent' in r && r.permanent));
  for (const l of ['en', 'ar']) { assert.ok(urls.some((u) => u.endsWith(`/${l}/services`))); assert.ok(!urls.some((u) => u.endsWith(`/${l}/divisions`))); }
  for (const f of ['src/components/Header.tsx', 'src/components/Footer.tsx', 'src/views/index.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /(href=\{`\/\$\{locale\}|\[+'|L\(`)\/divisions[`'#]/, f);
});
test('every open service asks for exactly three things, as its page heading says', () => { for (const s of services.filter((x) => x.open)) assert.equal(s.send.length, 3, s.slug); });
test('no public copy ranks countries or announces the next market, and names on the map carry no status', () => {
  const copy = ['site', 'landing', 'services', 'seo', 'guides', 'assistant'].map((f) => readFileSync(`src/content/${f}.ts`, 'utf8')).join('\n') + readFileSync('src/lib/assistant-ai.ts', 'utf8');
  assert.doesNotMatch(copy, /then the Gulf|next market|start in the UAE|Planned after|ثم الخليج|السوق التالي|نبدأ من الإمارات/);
  const map = JSON.parse(readFileSync('src/content/world-map.json', 'utf8')); for (const n of map.names) { assert.ok(n.en && /[\u0600-\u06ff]/.test(n.ar), n.en); assert.deepEqual(Object.keys(n).filter((k) => !['en', 'ar', 'x', 'y', 's'].includes(k)), [], 'a name on the map carries no status'); }
});
test('guides are complete, link to real pages and contain no em dash', () => {
  for (const g of guides) { if (g.to.startsWith('services/')) assert.ok(services.some((s) => `services/${s.slug}` === g.to)); assert.ok(!JSON.stringify(g).includes('\u2014')); for (const p of g.parts) for (const x of [p.h, ...(p.p ? [p.p] : []), ...(p.li ?? [])]) assert.ok(x.en && x.ar); }
  for (const l of Object.values(guideFor)) for (const x of l!) assert.ok(guides.some((g) => g.slug === x));
});

test('every service has a photograph that exists, and AI is shown by the robot', () => { for (const s of services) { assert.ok(photos[s.slug], s.slug); assert.ok(existsSync(`public/${photos[s.slug]}.webp`), photos[s.slug]); } assert.equal(photos['ai-development'], 'robot'); });
