import { PrismaClient } from '@prisma/client';
import { appendFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { config } from './core/config.js';
import { safeEqual } from './domain/crypto.js';

/**
 * Independent of the web panel, the API, Redis and every AI model (sections 03, 26 and 30).
 * It can stop all sending with a file even when the database is gone, and it can never release a stop.
 */
const c = config();
const db = new PrismaClient({ datasourceUrl: c.DATABASE_URL });
const state = { api: true, db: true, late: [] as string[], since: new Date().toISOString(), checkedAt: '' };
let fails = 0;

export async function haltByFile(reason: string) {
  await mkdir(dirname(c.HALT_FILE), { recursive: true });
  await writeFile(c.HALT_FILE, `${new Date().toISOString()} ${reason}\n`);
}
async function haltInDb(reason: string) {
  await db.$transaction(async (tx) => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(7001::bigint)`; await tx.halt.create({ data: { scope: 'ALL', targetId: '*', kind: 'FULL', cause: 'WATCHDOG', reason, activatedBy: 'svc:watchdog' } }); }, { timeout: 5000 });
}
async function check() {
  state.api = await fetch(`http://${process.env.API_HOST ?? '127.0.0.1'}:${c.PORT}/api/health`, { signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false);
  try {
    const beats = await db.serviceHeartbeat.findMany();
    state.db = true;
    state.late = beats.filter((b) => Date.now() - b.at.getTime() > 90_000).map((b) => b.service);
    // The newest audit hash is copied outside the database, so replacing the whole log there would show.
    const last = await db.auditEvent.findFirst({ orderBy: { seq: 'desc' }, select: { seq: true, hash: true } });
    if (last) {
      const line = `${last.seq} ${last.hash}`, prev = await readFile(c.AUDIT_ANCHOR_FILE, 'utf8').catch(() => '');
      if (!prev.trimEnd().endsWith(line)) { await mkdir(dirname(c.AUDIT_ANCHOR_FILE), { recursive: true }); await appendFile(c.AUDIT_ANCHOR_FILE, `${new Date().toISOString()} ${line}\n`); }
    }
  } catch { state.db = false; }
  state.checkedAt = new Date().toISOString();
  const bad = !state.api || !state.db || state.late.length > 0;
  fails = bad ? fails + 1 : 0;
  if (fails === 3 || (fails > 3 && fails % 120 === 0)) {
    const text = `Global AI Trading: api=${state.api ? 'ok' : 'DOWN'} db=${state.db ? 'ok' : 'DOWN'} late=${state.late.join(',') || '-'}`;
    console.error(text);
    const t = process.env.WATCHDOG_TELEGRAM_TOKEN, chat = process.env.WATCHDOG_TELEGRAM_CHAT;
    if (t && chat) await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }), signal: AbortSignal.timeout(8000) }).catch(() => undefined);
  }
}
const tries: number[] = [];
const server = createServer(async (q, r) => {
  const send = (s: number, b: object) => { r.writeHead(s, { 'content-type': 'application/json', 'cache-control': 'no-store' }); r.end(JSON.stringify(b)); };
  const path = (q.url ?? '/').split('?')[0];
  if (q.method === 'GET' && path === '/health') return send(state.api && state.db && !state.late.length ? 200 : 503, { ...state, halted: await stat(c.HALT_FILE).then(() => true, () => false) });
  if (q.method === 'POST' && path === '/halt') {
    const now = Date.now();
    while (tries.length && tries[0] < now - 60_000) tries.shift();
    const token = String(q.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
    if (!safeEqual(token, c.EMERGENCY_TOKEN)) { tries.push(now); return send(tries.length > 10 ? 429 : 401, { code: 'UNAUTHENTICATED' }); }
    // The file comes first: it works without a database and every send checks it.
    await haltByFile('watchdog emergency request');
    const inDb = await haltInDb('إيقاف طارئ من خارج اللوحة').then(() => true, () => false);
    console.error('EMERGENCY STOP activated');
    return send(200, { halted: true, file: true, database: inDb, note: 'Orders already at a broker are not cancelled. Check them at the broker.' });
  }
  send(404, { code: 'NOT_FOUND' });
});
if (require.main === module) {
  server.listen(c.WATCHDOG_PORT, process.env.WATCHDOG_HOST ?? c.HOST, () => console.log(`watchdog ready on ${c.WATCHDOG_PORT}`));
  void check(); setInterval(check, 15_000);
}
