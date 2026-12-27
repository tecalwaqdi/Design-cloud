import { config } from './config.js';
import { equity, newState } from './agents.js';
import { runCycle } from './cycle.js';
import { loginPage, dashboard } from './page.js';

const sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

async function same(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

const html = (body, status = 200) => new Response(body, {
  status,
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex' },
});

export default {
  async scheduled(_event, env) {
    await runCycle(env.DB, config);
  },

  async fetch(req, env) {
    if (!env.ADMIN_KEY) return new Response('ADMIN_KEY is not set', { status: 503 });
    const { pathname } = new URL(req.url);
    const session = hex(await sha(`session:${env.ADMIN_KEY}`));

    if (req.method === 'POST' && pathname === '/login') {
      const key = String((await req.formData()).get('key') ?? '');
      if (!(await same(key, env.ADMIN_KEY))) return html(loginPage('المفتاح غير صحيح'), 401);
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `s=${session}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000` } });
    }
    const cookie = req.headers.get('cookie')?.match(/(?:^|; )s=([0-9a-f]+)/)?.[1] ?? '';
    if (!(await same(cookie, session))) return html(loginPage(), 401);

    if (req.method === 'POST' && (pathname === '/pause' || pathname === '/resume')) {
      const paused = pathname === '/pause' ? 1 : 0;
      await env.DB.batch([
        env.DB.prepare('UPDATE state SET paused = ? WHERE id = 1').bind(paused),
        env.DB.prepare('INSERT INTO events (t, text) VALUES (?, ?)').bind(Date.now(), paused ? 'المالك: إيقاف الشراء' : 'المالك: استئناف الشراء'),
      ]);
      return new Response(null, { status: 303, headers: { location: '/' } });
    }
    if (req.method !== 'GET' || pathname !== '/') return new Response('Not found', { status: 404 });

    const [st, tr, eq, ev] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM state WHERE id = 1'),
      env.DB.prepare('SELECT json FROM trades ORDER BY id DESC LIMIT 30'),
      env.DB.prepare('SELECT t, value FROM equity ORDER BY t DESC LIMIT 2160'),
      env.DB.prepare('SELECT t, text FROM events ORDER BY id DESC LIMIT 40'),
    ]);
    const row = st.results[0];
    const state = row.json ? JSON.parse(row.json) : newState(config);
    return html(dashboard({
      cfg: config, state, row, equity: equity(state), now: Date.now(),
      trades: tr.results.map((x) => JSON.parse(x.json)), curve: eq.results.reverse(), events: ev.results,
    }));
  },
};
