// Load check against an isolated copy: node apps/web/e2e/run.mjs ../../../scripts/load.mjs (after first-trade.mjs). Never run it on a real installation.
import { readFileSync } from 'node:fs';
const O = process.env.ORIGIN, H = { cookie: JSON.parse(readFileSync(process.env.STATE)).cookies.map((c) => `${c.name}=${c.value}`).join('; '), origin: O, 'x-gat-csrf': '1', 'content-type': 'application/json' };
const call = async (m, p, b) => { const t = performance.now(), r = await fetch(`${O}/api/${p}`, { method: m, headers: H, body: b && JSON.stringify(b) }), j = await r.json().catch(() => null); return { ms: performance.now() - t, s: r.status, j }; };
if (process.env.DEPLOY_ENV !== 'test') throw new Error('isolated copy only');
await call('POST', 'auth/step-up', { password: 'Demo-owner-2027x' });
const rl = (await call('GET', 'settings')).j.find((x) => x.key === 'security.rateLimit');
// The highest limit the panel allows is 5000 a minute, so each part sends a fixed number of requests.
const up = await call('PUT', 'settings/security.rateLimit', { value: { ...rl.value, perMinute: 5000 }, version: rl.version }); if (up.s !== 200) throw new Error(JSON.stringify(up.j));
const acc = (await call('GET', 'accounts')).j[0], ins = (await call('GET', 'instruments?q=AAPL&mic=XNAS')).j.find((i) => i.symbol === 'AAPL');
const drive = async (name, users, count, fn) => { const l = [], t0 = performance.now(); let left = count; await Promise.all(Array.from({ length: users }, async () => { while (left-- > 0) l.push(await fn()); })); const t = l.map((x) => x.ms).sort((a, b) => a - b), q = (p) => Math.round(t[Math.floor(t.length * p)]), codes = {}; for (const x of l) codes[x.s] = (codes[x.s] ?? 0) + 1; console.log(`${name}: users=${users} requests=${l.length} per_second=${Math.round(l.length / ((performance.now() - t0) / 1000))} median=${q(0.5)}ms p95=${q(0.95)}ms p99=${q(0.99)}ms codes=${JSON.stringify(codes)}`); return codes; };
let bad = 0; const five = (c) => { for (const k in c) if (+k >= 500) bad += c[k]; };
const pages = ['dashboard', 'orders?take=50', `accounts/${acc.id}/valuation`, `quotes?ids=${ins.id}`, 'control'];
five(await drive('reading', 20, 3000, () => call('GET', pages[Math.floor(Math.random() * pages.length)])));
five(await drive('previews', 10, 800, () => call('POST', 'orders/preview', { accountId: acc.id, instrumentId: ins.id, side: 'BUY', type: 'MARKET', tif: 'DAY', qty: '1', requestId: 'load-check' })));
let mine = []; const orders = await drive('orders', 8, 300, async () => { const r = await call('POST', 'orders', { accountId: acc.id, instrumentId: ins.id, side: 'BUY', type: 'MARKET', tif: 'DAY', qty: '1', requestId: crypto.randomUUID() }); mine.push(r.j?.id); return r; }); five(orders);
const h = await call('POST', 'halts', { scope: 'ALL', reason: 'load check' }); console.log(`stop under load: ${Math.round(h.ms)}ms status=${h.s}`);
await new Promise((ok) => setTimeout(ok, 8000));
const l = (await call('GET', 'orders?take=500')).j.filter((o) => mine.includes(o.id)), st = {}; for (const o of l) st[o.status] = (st[o.status] ?? 0) + 1; console.log('order results', JSON.stringify(st));
if (bad || st.UNKNOWN || l.some((o) => ['QUEUED', 'SENDING'].includes(o.status))) { console.log('FAILED'); process.exitCode = 1; }
