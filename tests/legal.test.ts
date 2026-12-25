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
  assert.doesNotMatch(en, /\b(subscription|checkout|add to cart|clothing|perfume)\b/i);
});
