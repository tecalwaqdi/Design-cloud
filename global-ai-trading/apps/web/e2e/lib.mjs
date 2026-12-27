import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
export const ORIGIN = process.env.ORIGIN ?? 'http://localhost:3000', SHOTS = process.env.SHOTS;
/** A signed-in page that fails the test on any script error or unexpected console error. */
export async function open(o = {}) {
  const { expect: _expected, ...rest } = o;
  const b = await chromium.launch(), ctx = await b.newContext({ ignoreHTTPSErrors: process.env.INSECURE_TLS === '1', locale: 'ar', viewport: { width: 1360, height: 860 }, deviceScaleFactor: Number(process.env.SCALE ?? 1), storageState: process.env.STATE, ...rest }), errors = [];
  const watch = (p) => { p.setDefaultTimeout(12_000); p.on('pageerror', (e) => errors.push(`${p.url()} ${e.message}`)); p.on('console', (m) => m.type() === 'error' && !(o.expect ?? []).some((x) => x.test(`${m.text()} ${m.location().url}`)) && errors.push(`${p.url()} ${m.text()} ${m.location().url}`)); return p; };
  return { b, ctx, errors, watch, page: watch(await ctx.newPage()) };
}
export async function run(name, o, f) {
  const x = await open(o), t0 = Date.now();
  try { await f(x); assert.deepEqual(x.errors, []); console.log(`${name}: ok (${Math.round((Date.now() - t0) / 1000)}s)`); }
  catch (e) { await x.page.screenshot({ path: `${SHOTS ?? '/tmp'}/fail-${name}.png` }).catch(() => {}); console.log(`${name}: FAILED at ${x.page.url()}\n${e.message.slice(0, 2500)}`, x.errors.slice(0, 6)); process.exitCode = 1; }
  await x.b.close();
}
export const shot = async (p, n) => { if (SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${SHOTS}/${n}.png` }); } };
