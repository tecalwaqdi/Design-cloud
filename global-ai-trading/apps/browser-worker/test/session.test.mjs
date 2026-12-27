import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { serve, shutdown } from '../dist/server.js';

// A made-up broker page on this machine. No outside site is opened.
let mode = 'ok', sent = 0, leaked = 0;
const page = () => {
  if (mode === 'otp') return '<h1>Mock Broker</h1><input name="otp_code" value="123456">';
  if (mode === 'captcha') return '<h1>Mock Broker</h1><div class="g-recaptcha"></div>';
  if (mode === 'login') return '<h1>Mock Broker</h1><input type=password value=hunter2>';
  return `<h1>${mode === 'changed' ? 'New design' : 'Mock Broker'}</h1><b id=acc>${mode === 'other' ? 'X-2' : 'X-1'}</b><span id=cash>1,500.00</span>
  <form action=/send method=post><input id=sym><select id=side><option>BUY<option>SELL</select><input id=qty><button id=go>Send</button></form><img src="http://evil.example/x.png"><img src="http://127.0.0.2:PORT2/leak">
  <p data-sensitive>SECRET-NAME</p>`;
};
const site = createServer((q, r) => { if (q.url === '/send') sent++; if (q.url === '/leak') leaked++; r.setHeader('content-type', 'text/html'); r.end(page().replace('PORT2', site.address().port)); });
const T = 'internal-token-for-tests', api = serve(T); let base, url;
const call = async (method, path, body, token = T) => { const r = await fetch(base + path, { method, headers: { 'x-internal-token': token, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); return { status: r.status, body: r.headers.get('content-type').includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) }; };
let n = 0;
const start = async (m = 'ok', o = {}) => { mode = m; const id = `s${++n}`; const r = await call('POST', '/sessions', { id, startUrl: url, allowedDomains: ['127.0.0.1'], allowedActions: ['READ', 'DRAFT'], sensitiveSelectors: ['#cash'], expiresAt: new Date(Date.now() + 60000), fingerprint: { mustContain: ['Mock Broker'], accountSelector: '#acc', accountText: 'X-1', readSelectors: { cash: '#cash' }, draftSelectors: { symbol: '#sym', side: '#side', qty: '#qty' } }, ...o }); return { id, ...r }; };
before(async () => { await new Promise((r) => site.listen(0, r)); await new Promise((r) => api.listen(0, '127.0.0.1', r)); base = `http://127.0.0.1:${api.address().port}`; url = `http://127.0.0.1:${site.address().port}/`; });
after(async () => { await shutdown(); site.close(); api.close(); });

test('needs the internal token and a start page inside the allowed domains', async () => {
  assert.equal((await call('GET', '/sessions/x', undefined, 'bad')).status, 401);
  assert.equal((await start('ok', { startUrl: 'https://evil.example/' })).body.code, 'START_URL_OUTSIDE_POLICY');
});
test('reads and drafts, never submits, and blocks other domains', async () => {
  const s = await start(); assert.equal(s.body.state, 'RUNNING');
  assert.deepEqual((await call('POST', `/sessions/${s.id}/act`, { action: 'READ' })).body.values, { cash: '1,500.00' });
  const d = await call('POST', `/sessions/${s.id}/act`, { action: 'DRAFT', draft: { symbol: 'AAPL', side: 'SELL', qty: '3' } });
  assert.deepEqual([d.body.draft, d.body.submitted], [{ symbol: 'AAPL', side: 'SELL', qty: '3' }, false]);
  assert.equal((await call('POST', `/sessions/${s.id}/act`, { action: 'SUBMIT' })).body.code, 'BROWSER_SUBMIT_NOT_VERIFIED');
  assert.equal((await call('POST', `/sessions/${s.id}/act`, { action: 'DRAFT', draft: { password: 'x' } })).body.code, 'BROWSER_DRAFT_FIELDS');
  assert.equal(sent, 0); assert.equal(leaked, 0);
  await call('DELETE', `/sessions/${s.id}`);
  assert.equal((await call('GET', `/sessions/${s.id}`)).status, 404);
});
for (const [m, reason] of [['otp', 'OTP'], ['captcha', 'CAPTCHA'], ['login', 'LOGIN_REQUIRED'], ['changed', 'PAGE_CHANGED'], ['other', 'ACCOUNT_AMBIGUOUS']])
  test(`stops and calls the owner: ${reason}`, async () => {
    const s = await start(m); assert.deepEqual([s.body.state, s.body.reason], ['NEEDS_OWNER', reason]);
    assert.equal((await call('POST', `/sessions/${s.id}/act`, { action: 'READ' })).body.code, 'BROWSER_NEEDS_OWNER');
    await call('DELETE', `/sessions/${s.id}`);
  });
test('the owner takes over, types, and hands back only a page that passes', async () => {
  const s = await start('login');
  assert.equal((await call('POST', `/sessions/${s.id}/input`, { type: 'key', key: 'Tab' })).body.code, 'NOT_IN_CONTROL');
  assert.equal((await call('POST', `/sessions/${s.id}/takeover`)).body.state, 'OWNER_CONTROL');
  assert.equal((await call('POST', `/sessions/${s.id}/act`, { action: 'READ' })).body.code, 'BROWSER_NEEDS_OWNER');
  assert.equal((await call('POST', `/sessions/${s.id}/input`, { type: 'type', text: 'x' })).status, 200);
  assert.equal((await call('POST', `/sessions/${s.id}/handback`)).body.reason, 'LOGIN_REQUIRED');
  await call('DELETE', `/sessions/${s.id}`);
});
test('covers sensitive content in pictures and keeps sessions apart', async () => {
  const a = await start(), b = await start('ok', { sensitiveSelectors: [] });
  const [x, y] = [(await call('GET', `/sessions/${a.id}/screenshot`)).body, (await call('GET', `/sessions/${b.id}/screenshot`)).body];
  assert.equal(x.subarray(1, 4).toString(), 'PNG'); assert.notDeepEqual(x, y);
  await call('DELETE', `/sessions/${a.id}`); assert.equal((await call('GET', `/sessions/${b.id}`)).body.state, 'RUNNING');
  await call('DELETE', `/sessions/${b.id}`);
});
