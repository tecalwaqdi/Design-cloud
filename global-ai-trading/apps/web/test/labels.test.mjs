import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import * as L from '../src/lib/labels.ts';

const root = resolve(import.meta.dirname, '../../api/src');
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
const src = files(root).map((f) => readFileSync(f, 'utf8')).join('\n');

test('every refusal the server can send has an Arabic and an English explanation', () => {
  const codes = new Set([...src.matchAll(/(?:AppError\(|code: |add\([^;\n]*?, )'([A-Z][A-Z_]{3,})'/g)].map((m) => m[1]));
  assert.ok(codes.size > 60, `only ${codes.size} codes found`);
  const missing = [...codes].filter((c) => !L.REASON[c] && !L.MISC[c]).sort();
  assert.deepEqual(missing, []);
});
test('no label is empty or left in one language', () => {
  const bad = [];
  for (const [n, m] of Object.entries(L)) if (m && typeof m === 'object') for (const [k, v] of Object.entries(m)) if (!Array.isArray(v) || !v[0]?.trim() || !v[1]?.trim() || /[\u0600-\u06ff]/.test(v[1])) bad.push(`${n}.${k}`);
  assert.deepEqual(bad, []);
});
