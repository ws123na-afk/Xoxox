import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { guard, mask, MAX_OUT, messages, reply, worst } from '../src/lib/assistant-ai';
import { facts } from '../src/lib/assistant-facts';

function setup(say: unknown = 'We take requests for that part.', usage: object | undefined = { neurons: 30.2 }) {
  const db = new DatabaseSync(':memory:'); for (const f of readdirSync('cloudflare/migrations').sort()) db.exec(readFileSync(`cloudflare/migrations/${f}`, 'utf8')); const sent: string[] = [];
  const d1 = { prepare: (sql: string) => ({ bind: (...v: unknown[]) => ({ run: async () => db.prepare(sql).run(...(v as string[])) }) }) };
  const ai = { run: async (_: string, i: unknown) => { sent.push(JSON.stringify(i)); if (say instanceof Error) throw say; if (say === 'hang') return new Promise(() => {}); return { choices: [{ message: { content: say as string } }], usage }; } };
  return { db, d1, ai, sent, rows: () => db.prepare('select * from assistant_use').all() as { reserved: number; used: number | null }[] };
}
test('an answer is shown and its real cost recorded, without the words', async () => { const s = setup(); assert.deepEqual(await reply(s.d1, s.ai, 'net', 'Do you have a pump?', []), { status: 200, a: 'We take requests for that part.' }); assert.equal(s.rows()[0].used, 31); assert.doesNotMatch(JSON.stringify(s.rows()), /pump|requests/); });
test('questions asked together stop at the daily limit, and the model is not called after it', async () => {
  const s = setup('hang'); const each = worst(messages('Do you have a pump?', [])); const fit = Math.floor(8000 / each);
  const r = await Promise.all(Array.from({ length: fit + 15 }, (_, i) => reply(s.d1, s.ai, `n${i}`, 'Do you have a pump?', [], 20))); assert.equal(r.filter((x) => x.status === 429).length, 15); assert.equal(s.sent.length, fit);
  assert.ok(s.rows().reduce((n, x) => n + (x.used ?? x.reserved), 0) <= 8000);
});
test('one network gets 20 questions an hour and does not block another', async () => { const s = setup(); for (let i = 0; i < 20; i++) assert.equal((await reply(s.d1, s.ai, 'a', 'hi there', [])).status, 200); assert.equal((await reply(s.d1, s.ai, 'a', 'hi there', [])).status, 429); assert.equal((await reply(s.d1, s.ai, 'b', 'hi there', [])).status, 200); assert.equal(s.sent.length, 21); });
test('a failed or slow call keeps its reservation and shows no error text', async () => { for (const say of [new Error('secret detail'), 'hang']) { const s = setup(say); assert.deepEqual(await reply(s.d1, s.ai, 'a', 'hello there', [], 20), { status: 502 }); assert.equal(s.rows()[0].used, null); assert.ok(s.rows()[0].reserved > 0); } });
test('a finished call cannot be made cheaper, and old rows are removed', async () => { const s = setup(); await reply(s.d1, s.ai, 'a', 'hello there', []); assert.throws(() => s.db.exec('update assistant_use set used = 0'), /cannot change/); s.db.exec("insert into assistant_use (id, ip_hash, reserved, created_at) values ('old', 'z', 9, '2020-01-01T00:00:00.000Z')"); await reply(s.d1, s.ai, 'a', 'hello there', []); assert.equal(s.rows().length, 2); });
test('the longest possible question still fits one reservation', () => { for (const c of ['a', 'ض', '😀']) { const n = worst(messages(c.repeat(300), [{ q: c.repeat(300), a: c.repeat(900) }, { q: c.repeat(300), a: c.repeat(900) }])); assert.ok(n > MAX_OUT * 27273 / 1e6 && n <= 400, `${c} ${n}`); } });
test('emails and phone numbers never reach the model, in the question or earlier turns', async () => {
  const s = setup(); await reply(s.d1, s.ai, 'a', 'call me +971 50 123 4567 or ٠٥٠١٢٣٤٥٦٧ or me@mail.example', [{ q: 'I am a@b.example', a: 'ok 0501234567' }]);
  assert.doesNotMatch(s.sent[0], /mail\.example|b\.example|123 4567|1234567/); assert.match(s.sent[0], /\[email\]/); assert.match(s.sent[0], /\[number\]/); assert.equal(mask('MAN TGX 18.440 from 2015'), 'MAN TGX 18.440 from 2015');
});
test('invented numbers, prices, links, contacts and other languages are held back', () => {
  for (const bad of ['', 'UNKNOWN', 'It costs AED 450.', 'It takes 5 days.', 'Usually two weeks.', 'It is available now.', 'We are a dealer', 'It costs five hundred', 'Delivery is in January', 'Yes, 500 is the price.', 'It costs 12 volts', 'We ship in May', 'Our local partner delivers', 'السعر خمسمئة', 'القطعة متاحة', 'نحن موزع لها', 'It costs five euros', 'Delivery takes a fortnight', 'Visit example.co.uk', 'Call 17', 'Dial 24', 'Yes, it is in stock', 'We are an authorised dealer', 'It will arrive tomorrow', 'هذا أرخص', 'القطعة متوفرة لدينا', 'سيصل خلال يوم واحد', 'Open 24 hours a day.', 'خلال أسبوعين', 'خلال ثلاثة أيام', 'يستغرق ٥ أيام', 'Save 50% today', 'See www.example.com', 'Write to a@b.co', 'Visit omnexgulf.com', 'About 200 dollars', '我们可以帮助您 yes', 'x'.repeat(901)]) assert.equal(guard(bad, 'question'), null, bad);
  assert.equal(guard('السعر مئة درهم', 'كم السعر'), null); assert.equal(guard('Send the VIN.', 'كم سعر المضخة'), null);
  assert.equal(guard('**Send** the VIN — then we check.', 'what do I send'), 'Send the VIN, then we check.'); assert.equal(guard('أرسل رقم الهيكل.', 'ماذا أرسل'), 'أرسل رقم الهيكل.');
});
test('denials and ordinary answers still get through', () => { for (const x of ['No, we are not a dealer. We are an independent supplier.', 'That line is not open yet, so we record your interest.', 'We may ask for a measurement.', 'We source it to order and check the fit first. Please send the VIN.']) assert.equal(guard(x, 'question'), x); for (const x of ['لا، لسنا وكيلاً. نحن مورّد مستقل.', 'هذه الخدمة غير متاحة حالياً ونسجل اهتمامك فقط.', 'سنتحقق من التوافق أولاً، ثم نرسل عرض السعر.']) assert.equal(guard(x, 'سؤال'), x); });
test('the reservation covers every byte that is sent', () => { const m = messages('hello', []); assert.ok(worst(m) >= m.reduce((n, x) => n + Buffer.byteLength(x.content), 0) * 9091 / 1e6 + MAX_OUT * 27273 / 1e6); });
test('the AI knows only published copy, and nothing private', () => { assert.match(facts, /NOT OPEN YET/); assert.doesNotMatch(facts, /[\u0600-\u06ff]|undefined|\[object|shareholder|AED|\bshares?\b(?!d)/i); for (const x of ['src/content/landing.ts', 'src/content/services.ts']) assert.ok(readFileSync(x, 'utf8').length); });
