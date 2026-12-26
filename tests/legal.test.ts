import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legal, reviewed, versions, current, draftNote, contactNote } from '../src/content/legal';

const strings = () => Object.values(legal).flatMap((d) => [d.t, ...d.s.flatMap((s) => [s.t, s.p, ...(s.more ?? [])])]).concat(draftNote, contactNote.t, contactNote.p);

test('every legal string has English and Arabic, and no em or en dash', () => {
  for (const s of strings()) {
    assert.ok(s.en.trim() && s.ar.trim(), `missing a language: ${s.en || s.ar}`);
    assert.doesNotMatch(s.en + s.ar, /[—–]/, `dash in: ${s.en.slice(0, 60)}`);
    assert.ok(/[\u0621-\u064a]/.test(s.ar), `Arabic side is not Arabic: ${s.ar.slice(0, 60)}`);
  }
});
test('legal pages stay drafts until a lawyer review and owner approval are recorded', () => {
  assert.equal(reviewed, false);
  for (const v of versions) { assert.equal(v.effective, null); assert.equal(v.approvedBy, null); }
  assert.ok(versions.length > 0 && current === versions[versions.length - 1]);
  assert.equal(new Set(versions.map((v) => v.id)).size, versions.length, 'version ids are unique');
  assert.deepEqual([...versions.map((v) => v.date)].sort(), versions.map((v) => v.date), 'versions are in date order');
});
test('an approved version needs a reviewer and an approver, and only then may the pages lose the draft notice', () => {
  const approved = versions.filter((v) => v.effective); if (reviewed) assert.ok(approved.length > 0);
  for (const v of approved) assert.ok(v.reviewedBy && v.approvedBy && v.effective);
});
test('the pages never offer what OMNEX does not do: no online payment, no marketplace sales', () => {
  const en = strings().map((s) => s.en).join(' ');
  assert.match(en, /Online payments are switched off/); assert.match(en, /Marketplace sales are not offered/);
  assert.doesNotMatch(en, /\b(checkout|add to cart|clothing|perfume)\b/i);
});

/** Every English string in a content module, found by walking its exports. */
const english = (mod: Record<string, unknown>) => { const out: string[] = []; const walk = (v: unknown) => { if (!v || typeof v !== 'object') return; if ('en' in v && typeof (v as { en: unknown }).en === 'string') { out.push((v as { en: string }).en); return; } for (const x of Object.values(v)) walk(x); }; walk(mod); return out; };

test('software and SaaS are advertised for enquiry only: no subscription, recurring payment or self-service purchase', async () => {
  const mods = await Promise.all(['services', 'site', 'landing', 'seo', 'advisor', 'guides', 'parts'].map((m) => import(`../src/content/${m}`)));
  const site = mods.flatMap(english).join(' \n');
  assert.ok(site.length > 1000, 'the content modules were read');
  assert.doesNotMatch(site, /\b(subscribe|sign up|monthly or annual|free trial|start (your )?trial|buy now|add to cart|checkout|pay now|per month|\/mo)\b/i);
  const terms = legal.terms.s.flatMap((s) => [s.p, ...(s.more ?? [])]).map((s) => s.en).join(' ');
  assert.match(terms, /takes enquiries for them only: it sells no subscriptions, takes no automatic or recurring payments and offers no self-service purchase or sign-up/);
  for (const p of ['Tyre Pulse', 'EasyVoiceQuote', 'LoadPulse', 'ANUM360 OS']) assert.ok(terms.includes(p), `${p} is named in the terms`);
  assert.match(terms, /licensed under its own written agreement/);
});

test('the privacy page describes the helper and access as they work today, in both languages', () => {
  const all = legal.privacy.s.flatMap((s) => [s.t, s.p, ...(s.more ?? [])]), en = all.map((s) => s.en).join(' '), ar = all.map((s) => s.ar).join(' ');
  assert.match(en, /contains the @ sign[^.]*none of it is passed to the AI model/); assert.match(ar, /علامة @/);
  assert.match(en, /seven or more digits/); assert.match(ar, /سبعة أرقام أو أكثر/);
  assert.doesNotMatch(en, /individual account|after signing in|behind our login/, 'live requests are not opened through a team dashboard yet'); assert.doesNotMatch(ar, /بحسابات فردية|عبر حساب فردي|لا يمكن عكسها/);
  assert.match(en, /A minimal record stays/); assert.match(ar, /سجل محدود/); assert.doesNotMatch(ar, /أنعم/, 'the helper is أنوم everywhere');
});
