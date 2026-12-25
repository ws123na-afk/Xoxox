import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answers, anum, featured, match, whatsappLink } from '../src/content/assistant';
import { landing } from '../src/content/landing';
import { addToDraft, QUOTE_DRAFT } from '../src/lib/draft';
import { trustedOrigin } from '../src/lib/origin';

const site = 'https://omnex.example';
test('the form accepts its own address and nothing that resembles it', () => {
  assert.equal(trustedOrigin(site, site), true);
  for (const o of [null, '', 'null', 'not a url', 'http://omnex.example', 'https://omnex.example:8443', 'https://omnex.example.evil.com', 'https://evil.omnex.example', 'https://omnex.example/', 'https://user@omnex.example', 'http://localhost:3000']) assert.equal(trustedOrigin(o, site), false, String(o));
});
test('this computer is accepted only in development', () => {
  assert.equal(trustedOrigin('http://127.0.0.1:3000', site, true), true); assert.equal(trustedOrigin('http://localhost:3107', site, true), true);
  assert.equal(trustedOrigin('http://localhost.evil.com', site, true), false); assert.equal(trustedOrigin('http://localhost:3000', site, false), false);
});

const box = (start?: string) => { const m = new Map(start === undefined ? [] : [[QUOTE_DRAFT, start]]); let writes = 0; return { s: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { writes++; m.set(k, v); } }, raw: () => m.get(QUOTE_DRAFT), writes: () => writes }; };
test('a number goes in the chosen field and every other value survives', () => {
  const b = box('{"message":"two pumps","make":"Volvo"}'); assert.equal(addToDraft(() => b.s, 'part_number', '1HGCM82633A004352'), 'written');
  assert.deepEqual(JSON.parse(b.raw()!), { message: 'two pumps', make: 'Volvo', part_number: '1HGCM82633A004352' }); // 17 characters, but the visitor said part number
  assert.equal(addToDraft(() => b.s, 'vin', 'ABC'), 'written'); assert.equal(JSON.parse(b.raw()!).vin, 'ABC');
});
test('an existing number is never replaced', () => { const b = box('{"vin":"OLD","message":"x"}'); assert.equal(addToDraft(() => b.s, 'vin', 'NEW'), 'kept'); assert.equal(b.raw(), '{"vin":"OLD","message":"x"}'); assert.equal(b.writes(), 0); });
test('unreadable or blocked storage is left alone', () => {
  for (const bad of ['{oops', '[]', 'null', '7']) { const b = box(bad); assert.equal(addToDraft(() => b.s, 'vin', 'A'), 'blocked'); assert.equal(b.raw(), bad); }
  assert.equal(addToDraft(() => { throw new Error('denied'); }, 'vin', 'A'), 'blocked');
});

test('common questions reach the right published answer, in both languages', () => {
  const ask: [string, string | undefined][] = [
    ['I dont have the part number', 'no-number'], ['is it genuine or a copy?', 'genuine'], ['Are you a Volvo dealer?', 'dealer'], ['when do I have to pay', 'pay'], ['how do I pay?', 'pay'], ['the part came damaged', 'damaged'], ['do you deliver to Oman', 'countries'], ['can you make an app', 'software'], ['can I buy online', 'online'], ['how much is a quotation', 'price'], ['How much does a pump cost?', 'price'], ['I have the part number', undefined], ['my part number is 123', undefined], ['I don’t have the VIN', 'no-number'], ["I don't have the serial", 'no-number'], ['I do not have an account', undefined], ['hydraulic system parts for a loader', undefined], ['what is wrong with my engine', undefined], ['how long does delivery take', 'time'], ['my email address changed', undefined], ['how does it work', 'how'], ['whats your phone number', 'contact'], ['أعطني رقم الهاتف', 'contact'],
    ['هل القطعة أصلية؟', 'genuine'], ['متى أدفع', 'pay'], ['كيف أدفع؟', 'pay'], ['ليس لدي رقم القطعة', 'no-number'], ['هل تشحنون إلى السعودية', 'countries'], ['هل أنتم وكيل', 'dealer'], ['كم سعر العرض', 'price'], ['كم سعر المضخة', 'price'], ['لدي رقم القطعة', undefined], ['متى تصل القطعة', 'time'], ['قطع نظام هيدروليك', undefined],
    ['what is the weather', undefined], ['<img src=x onerror=alert(1)>', undefined], ['', undefined], ['(((((.*', undefined], ['approval happy payload', undefined],
  ];
  for (const [q, id] of ask) assert.equal(match(q)?.id, id, q);
});
test('a question about the price of goods is never answered as if the goods were free', () => { const a = match('how much does a pump cost')!.a; assert.match(a.en, /quote each grade in writing\. The quotation is free/); });
test('every answer is copy the site already publishes', () => {
  const published = ['landing', 'site'].map((f) => readFileSync(`src/content/${f}.ts`, 'utf8')).join('\n');
  for (const a of answers) for (const l of ['en', 'ar'] as const) { if (a.id === 'how' || a.id === 'contact') continue; for (const part of a.id === 'price' ? [landing.how[1].p[l], landing.finalP[l]] : [a.a[l]]) assert.ok(a.a[l].includes(part) && published.includes(part), `${a.id} ${l}`); }
  assert.ok(featured.every((id) => answers.some((a) => a.id === id)));
  for (const x of Object.values(anum)) { assert.ok(x.en && x.ar); assert.doesNotMatch(x.en + x.ar, /—/); }
});
test('the WhatsApp button needs a real number and carries only the fixed greeting', () => {
  for (const bad of ['', 'soon', '0501234567', '123', '1234567890123456']) assert.equal(whatsappLink(bad, 'hi'), null, bad);
  assert.equal(whatsappLink('+971 50 000 0000', 'Hello & hi'), 'https://wa.me/971500000000?text=Hello%20%26%20hi');
});
test('the helper calls nothing but its own AI route', () => { const code = ['src/components/Assistant.tsx', 'src/content/assistant.ts', 'src/lib/draft.ts'].map((f) => readFileSync(f, 'utf8')).join('\n'); assert.deepEqual(code.match(/fetch\([^,]+/g), ["fetch('/api/assistant'"]); assert.doesNotMatch(code, /sendBeacon|XMLHttpRequest|WebSocket|dangerouslySetInnerHTML|localStorage/); });
