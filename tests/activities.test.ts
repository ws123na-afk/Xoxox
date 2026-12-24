import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activities, inGroup, kindFor, services } from '../src/content/services';
import { enquirySchema } from '../src/lib/enquiry-schema';

test('the site lists exactly the ten activities on the licence application', () => {
  assert.deepEqual(activities.map((a) => a.official).sort(), ['Artificial Intelligence Developing Services', 'Cars New Spare Parts Trading - Import & Export', 'Commercial Brokers', 'E-Commerce', 'Heavy Equipment & Machinery Spare Parts Trading Import & Export', 'Information Technology Consultancy', 'Software publishing', 'Specialized design activities', 'Web portals', 'Wholesale of Electronic Devices Trading For Specializations']);
  assert.deepEqual([inGroup('trade').length, inGroup('services').length, inGroup('commerce').length], [3, 6, 1]);
  assert.equal(services.filter((s) => s.official).length, 10);
});
test('every page has both languages and a request kind the server accepts', () => {
  assert.equal(new Set(services.map((s) => s.slug)).size, services.length);
  for (const s of services) {
    for (const x of [s.t, s.lead, ...s.does, ...s.send]) assert.ok(x.en && x.ar, s.slug);
    assert.ok(enquirySchema.safeParse({ kind: kindFor(s), category: s.slug, name: 'Test Person', email: 'a@example.com', consent: 'on' }).success, s.slug);
  }
});
