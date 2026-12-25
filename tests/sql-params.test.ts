import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : []; });

// The hosted Postgres driver (postgres.js) sees a `$1::jsonb` parameter as JSON and encodes the text a second time, so the
// function gets a JSON string, not an object (found on staging: every copied request was refused as incomplete). The local
// engine does not do this, so only this check catches it. Cast through text: `$1::text::jsonb`.
test('JSON parameters are cast through text, so both database drivers send the same object', () => {
  const bad = files('src').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\$\d+::jsonb?\b/g)].map((m) => `${f}: ${m[0]}`));
  assert.deepEqual(bad, []);
});

// The same driver sends a JS array parameter as one plain string when it does not know the type, so text[] arguments are
// rebuilt from JSON in SQL instead. Found on staging: erasures never reached the dashboard copy ("malformed array literal").
test('erasures reach the dashboard copy as a JSON list, not a driver array', () => {
  const sync = readFileSync('src/app/(internal)/dashboard/requests-sync.ts', 'utf8');
  assert.match(sync, /app\.apply_erasures\(array\(select jsonb_array_elements_text\(\$1::text::jsonb\)\)\)', \[JSON\.stringify\(erased\)\]/);
  assert.doesNotMatch(sync, /apply_erasures\(\$1\)/);
});
