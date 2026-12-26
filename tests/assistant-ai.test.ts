import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { guard, hasAddress, mask, MAX_OUT, messages, reply, worst } from '../src/lib/assistant-ai';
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
test('invented numbers, prices, links, contacts and other languages are held back', () => {
  for (const bad of ['', 'UNKNOWN', 'It costs AED 450.', 'It takes 5 days.', 'Usually two weeks.', 'It is available now.', 'We are a dealer', 'It costs five hundred', 'Delivery is in January', 'Yes, 500 is the price.', 'It costs 12 volts', 'We ship in May', 'Our local partner delivers', 'السعر خمسمئة', 'القطعة متاحة', 'نحن موزع لها', 'It costs five euros', 'Delivery takes a fortnight', 'Visit example.co.uk', 'Call 17', 'Dial 24', 'Yes, it is in stock', 'We are an authorised dealer', 'It will arrive tomorrow', 'هذا أرخص', 'القطعة متوفرة لدينا', 'سيصل خلال يوم واحد', 'Open 24 hours a day.', 'خلال أسبوعين', 'خلال ثلاثة أيام', 'يستغرق ٥ أيام', 'Save 50% today', 'See www.example.com', 'Write to a@b.co', 'Visit omnexgulf.com', 'About 200 dollars', '我们可以帮助您 yes', 'x'.repeat(901)]) assert.equal(guard(bad, 'question'), null, bad);
  assert.equal(guard('السعر مئة درهم', 'كم السعر'), null); assert.equal(guard('Send the VIN.', 'كم سعر المضخة'), null);
  assert.equal(guard('**Send** the VIN — then we check.', 'what do I send'), 'Send the VIN, then we check.'); assert.equal(guard('أرسل رقم الهيكل.', 'ماذا أرسل'), 'أرسل رقم الهيكل.');
});
test('denials and ordinary answers still get through', () => { for (const x of ['No, we are not a dealer. We are an independent supplier.', 'That line is not open yet, so we record your interest.', 'We may ask for a measurement.', 'We source it to order and check the fit first. Please send the VIN.']) assert.equal(guard(x, 'question'), x); for (const x of ['لا، لسنا وكيلاً. نحن مورّد مستقل.', 'هذه الخدمة غير متاحة حالياً ونسجل اهتمامك فقط.', 'سنتحقق من التوافق أولاً، ثم نرسل عرض السعر.']) assert.equal(guard(x, 'سؤال'), x); });
test('the reservation covers every byte that is sent', () => { const m = messages('hello', []); assert.ok(worst(m) >= m.reduce((n, x) => n + Buffer.byteLength(x.content), 0) * 9091 / 1e6 + MAX_OUT * 27273 / 1e6); });
test('the AI knows only published copy, and nothing private', () => { assert.match(facts, /NOT OPEN YET/); assert.doesNotMatch(facts, /[\u0600-\u06ff]|undefined|\[object|shareholder|AED|\bshares?\b(?!d)/i); for (const x of ['src/content/landing.ts', 'src/content/services.ts']) assert.ok(readFileSync(x, 'utf8').length); });

/** Everything the visitor typed that would reach the model. */
const sentText = (q: string, past: { q: string; a: string }[] = []) => messages(q, past).slice(1).map((m) => m.content).join('\n');

test('a question with an @ in it never reaches the model, whatever form the address takes', async () => {
  const forms = ['me@mail.example', 'ali＠example.com', 'ali﹫example.com', '"Alice Smith"@example.com', '"Alice Smith".jones@example.com', 'ali@example .com', 'ali\n\n@example.com', 'ali@exam\nple.com',
    'ali\u200b@example.com', 'alice\u0000smith@example.com', '「Alice」@example.com', '1234567@example.com', 'ali@example.com,bob@ second.org', 'Alice\u2028@example.com', '½@example.com', 'علي@مثال.امارات', '@'];
  for (const x of forms) {
    assert.ok(hasAddress(x), JSON.stringify(x));
    const s = setup(); assert.deepEqual(await reply(s.d1, s.ai, 'n', `Need a pump, write to ${x}`, []), { status: 200, a: null }, 'the visitor gets the published answer');
    assert.equal(s.sent.length, 0, `the model was called for ${JSON.stringify(x)}`); assert.equal(s.rows().length, 0, 'and nothing was counted against the limit');
    assert.doesNotMatch(sentText(x), /@|＠|﹫|example|Alice|ali/i, 'messages() is safe on its own too');
  }
});
test('an earlier turn with an @ in it is left out, and the other turn stays', async () => {
  for (const bad of [{ q: 'I am a@b.example', a: 'Noted.' }, { q: 'Who are you?', a: 'Write to a@b.example' }]) {
    const s = setup(); await reply(s.d1, s.ai, 'n', 'Do you have a pump?', [bad, { q: 'Do you sell filters?', a: 'We take requests.' }]);
    assert.equal(s.sent.length, 1); assert.doesNotMatch(s.sent[0], /b\.example/); assert.match(s.sent[0], /Do you sell filters/); assert.match(s.sent[0], /Do you have a pump/);
    assert.equal((JSON.parse(s.sent[0]) as { messages: unknown[] }).messages.length, 4, 'both halves of the turn are gone');
  }
});
test('only three characters read as @', () => {
  const found: string[] = []; for (let c = 0; c < 0x110000; c++) if (c < 0xd800 || c > 0xdfff) { const x = String.fromCodePoint(c); if (x.normalize('NFKC').includes('@')) found.push(x); }
  assert.deepEqual(found, ['@', '﹫', '＠']); assert.ok(found.every(hasAddress));
});
test('a number of seven or more digits is masked in every common written form, in the question and earlier turns', () => {
  for (const x of ['+971 50 123 4567', '(202) 555-0123', '[202] 555-0123', '050\u20111234567', '050  -  1234567', '555-0123', '050"1234567', '050"123"4567', '050™1234567', '0501₨234₨567', '050 123\n4567', '050ـ123ـ4567', '050\u31641234567', '050\u00001234567',
    '٠٥٠١٢٣٤٥٦٧', '۰۵۰۱۲۳۴۵۶۷', '０５０１２３４５６７', '०५०१२३४५६७', '①②③④⑤⑥⑦', '❶❷❸❹❺❻❼'])
    for (const text of [sentText(`call ${x} now`), sentText('hi', [{ q: `call ${x} now`, a: `ok ${x}` }])]) {
      assert.match(text, /\[number\]/, JSON.stringify(x)); assert.doesNotMatch(text, /\p{N}/u, `${JSON.stringify(x)} left ${JSON.stringify(text)}`);
    }
});
test('every character that is not a letter or a digit is a separator', () => {
  const missed: string[] = [];
  for (let c = 0; c < 0x110000; c++) { if (c >= 0xd800 && c <= 0xdfff) continue; const x = String.fromCodePoint(c); if (/[\p{L}\p{N}]/u.test(x) || hasAddress(x)) continue; if (/\p{N}/u.test(mask(`050${x}123${x}4567`))) missed.push(c.toString(16)); }
  assert.deepEqual(missed, []);
});
test('ordinary sizes, models and short part numbers are kept', () => {
  for (const x of ['MAN TGX 18.440 from 2015', 'part 6204-2RS, 2 pieces, model 2019', 'a 1/2" hose, 12V', 'filter 1R-0716', 'grade 15W-40', "I don't have the VIN"]) assert.equal(mask(x), x);
});
test('a number at the length limit is masked before the text is shortened', () => {
  for (let pad = 280; pad <= 610; pad++) assert.doesNotMatch(sentText('x'.repeat(Math.min(pad, 289)) + ' 5551234567', [{ q: 'hi', a: 'x'.repeat(pad) + ' 5551234567' }]), /\d/, `at ${pad}`);
  assert.doesNotMatch(sentText('hi', [{ q: 'hi', a: '1'.repeat(3993) + 'x5551234567' }]), /\d/, 'text longer than the route allows is not sent at all');
});
test('characters that expand when normalised cannot push a call past its cost limit', () => {
  const limit = Number(/reserved between 1 and (\d+)/.exec(readFileSync('cloudflare/migrations/0002_assistant.sql', 'utf8'))![1]);
  for (const c of ['\uFDFA', 'ض', '😀']) { const q = c.repeat(300 / c.length), a = c.repeat(900 / c.length); assert.ok(worst(messages(q, [{ q, a }, { q, a }])) <= limit, c); }
});
test('masking stays fast on deliberately awkward input', () => {
  for (const x of ['1 '.repeat(450), '1"'.repeat(450), '1 - '.repeat(220) + 'x', '1'.repeat(900), ('1 '.repeat(5) + 'x').repeat(80), '\uFDFA'.repeat(900)]) { const t = performance.now(); mask(x); assert.ok(performance.now() - t < 100, x.slice(0, 8)); }
});
test('a reply that repeats a placeholder is not shown', () => { assert.equal(guard('We will call [number] soon.', 'can you call me'), null); });
