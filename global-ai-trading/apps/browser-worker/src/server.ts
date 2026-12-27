import { existsSync } from 'node:fs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, IncomingMessage, Server } from 'node:http';
import { Browser, chromium } from 'playwright-core';
import { Policy, Refused, Session } from './session.js';

const h = (s: string) => createHash('sha256').update(s).digest();
let browser: Promise<Browser> | undefined;
/** This process holds no broker key, no database address and no master key. */
function getBrowser() {
  return (browser ??= (async () => {
    const executablePath = process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
    const b = await chromium.launch({ headless: true, executablePath, args: process.env.CHROMIUM_NO_SANDBOX === '1' ? ['--no-sandbox'] : [], chromiumSandbox: process.env.CHROMIUM_NO_SANDBOX !== '1' });
    b.on('disconnected', () => { browser = undefined; }); return b;
  })().catch((e) => { browser = undefined; throw e; }));
}
const sessions = new Map<string, Session>();
async function body(q: IncomingMessage) { let s = ''; for await (const c of q) { s += c; if (s.length > 100_000) throw new Refused('TOO_LARGE', 413); } return s ? JSON.parse(s) : {}; }

export function serve(token: string): Server {
  setInterval(() => { for (const [id, s] of sessions) if (Date.now() > +new Date(s.policy.expiresAt)) { sessions.delete(id); void s.close(); } }, 5000).unref();
  return createServer(async (q, r) => {
    const send = (st: number, b: unknown) => { r.writeHead(st, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify(b)); };
    const u = new URL(q.url ?? '/', 'http://x'), [, root, id, op] = u.pathname.split('/');
    try {
      if (u.pathname === '/health') return send(200, { ok: true, sessions: sessions.size });
      if (!timingSafeEqual(h(String(q.headers['x-internal-token'] ?? '')), h(token))) return send(401, { code: 'UNAUTHENTICATED' });
      if (root !== 'sessions') return send(404, { code: 'NOT_FOUND' });
      if (q.method === 'POST' && !id) {
        const p = (await body(q)) as Policy;
        if (sessions.size >= 5) throw new Refused('TOO_MANY_SESSIONS', 429);
        if (!Session.allowed(p.startUrl, p.allowedDomains)) throw new Refused('START_URL_OUTSIDE_POLICY', 422);
        const s = await Session.open(await getBrowser(), p);
        sessions.set(p.id, s); return send(201, s.view());
      }
      const s = sessions.get(id ?? '');
      if (!s) return send(404, { code: 'BROWSER_SESSION_GONE' });
      if (q.method === 'DELETE') { sessions.delete(id!); await s.close(); return send(200, s.view()); }
      if (q.method === 'GET' && op === 'screenshot') { const b = await s.screenshot(u.searchParams.get('owner') === '1'); r.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store' }); return r.end(b); }
      if (q.method === 'GET' && !op) return send(200, await s.inspect());
      if (q.method !== 'POST') return send(405, { code: 'NOT_FOUND' });
      const b = await body(q);
      if (op === 'act') return send(200, await s.act(b));
      if (op === 'takeover') return send(200, s.takeover());
      if (op === 'handback') return send(200, await s.handback());
      if (op === 'input') return send(200, await s.input(b));
      send(404, { code: 'NOT_FOUND' });
    } catch (e: any) {
      if (e instanceof Refused) return send(e.status, { code: e.code, detail: e.detail, state: sessions.get(id ?? '')?.view() });
      // The message can contain page text, so only the kind of failure is reported.
      console.error('browser failure', e?.name); send(502, { code: 'BROWSER_FAILED', detail: e?.name });
    }
  });
}
export async function shutdown() { for (const s of sessions.values()) await s.close(); sessions.clear(); await (await browser)?.close(); }
if (require.main === module) {
  const token = process.env.INTERNAL_TOKEN;
  if (!token || token.length < 16) throw new Error('INTERNAL_TOKEN is required');
  serve(token).listen(Number(process.env.BROWSER_PORT ?? 4100), process.env.HOST ?? '127.0.0.1', () => console.log('browser worker ready'));
  for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => void shutdown().finally(() => process.exit(0)));
}
