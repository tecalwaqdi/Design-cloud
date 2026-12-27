// Opens every page and tab in both languages and themes, on a computer and a phone. Fails on script errors and sideways scrolling.
import assert from 'node:assert/strict';
import { run, shot, ORIGIN } from './lib.mjs';
const PAGES = ['', 'start', 'trade', 'orders', 'accounts', 'markets', 'exchanges', 'news', 'brokers', 'strategies', 'mandates', 'risk', 'halt', 'agents', 'browser', 'reports', 'notifications', 'users', 'security', 'vault', 'audit', 'system', 'settings'];
const visit = (tag, o, setup) => run(`pages-${tag}`, o, async ({ page: p }) => {
  await p.goto(ORIGIN); await p.getByRole('heading', { level: 1 }).waitFor(); if (setup) await setup(p);
  const sideways = [];
  for (const x of PAGES) {
    await p.goto(`${ORIGIN}/${x}`); await p.getByRole('heading', { level: 1 }).waitFor(); await p.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {}); await shot(p, `${tag}-${x || 'home'}`);
    const wide = async (w) => { const e = await p.evaluate(() => (document.documentElement.scrollWidth <= screen.width + 1 && scrollX === 0 ? null : [document.documentElement.scrollWidth, ...[...document.querySelectorAll('main *')].filter((x) => x.scrollWidth > screen.width && getComputedStyle(x).overflowX === 'visible').slice(-3).map((x) => `${x.tagName}.${String(x.className).slice(0, 90)}`)].join(' | '))); if (e) sideways.push(`${w}: ${e}`); };
    await wide(x);
    const tabs = p.locator('main [role=tab]'), n = await tabs.count();
    for (let i = 1; i < n; i++) { const l = await tabs.nth(i).innerText(); await tabs.nth(i).click(); await p.waitForTimeout(350); await wide(`${x} / ${l}`); await shot(p, `${tag}-${x}-${i}`); }
  }
  assert.deepEqual(sideways, [], 'pages that scroll sideways');
});
// Three fast browsers from one address would meet the request limit, so this separate copy gets a higher one.
await run('limit', {}, async ({ ctx }) => {
  const h = { 'x-gat-csrf': '1', origin: ORIGIN }, l = await (await ctx.request.get(`${ORIGIN}/api/settings`)).json(), v = l.find((x) => x.key === 'security.rateLimit');
  const r = await ctx.request.put(`${ORIGIN}/api/settings/security.rateLimit`, { headers: h, data: { value: { ...v.value, perMinute: 5000 }, version: v.version } });
  assert.equal(r.status(), 200, await r.text());
});
const only = process.env.ONLY, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const all = { 'ar-light': [{}], 'en-dark': [{ colorScheme: 'dark' }, (p) => p.getByRole('button', { name: 'English' }).click()], 'ar-phone': [phone] };
await Promise.all(Object.entries(all).filter(([k]) => !only || k === only).map(([k, [o, s]]) => visit(k, o, s)));
