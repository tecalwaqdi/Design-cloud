// Runs the browser tests against a complete, separate copy of the platform: own database, Redis index, ports and keys.
// Usage (after a build, with the development PostgreSQL and Redis running): node apps/web/e2e/run.mjs [test.mjs ...]
import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../..'), dir = mkdtempSync(join(tmpdir(), 'gat-e2e-')), hex = () => randomBytes(16).toString('hex');
const pg = process.env.TEST_PG ?? 'postgresql://gat:gat@127.0.0.1:55432', redis = process.env.TEST_REDIS ?? 'redis://127.0.0.1:56379', DB = 'gat_e2e_test';
const env = { ...process.env, DATABASE_URL: `${pg}/${DB}`, REDIS_URL: `${redis}/15`, DEPLOY_ENV: 'test', MASTER_KEY: randomBytes(32).toString('base64'), MASTER_KEY_FILE: '', INTERNAL_TOKEN: hex(), EMERGENCY_TOKEN: hex(), SETUP_TOKEN: 'e2e-setup', HALT_FILE: join(dir, 'HALT'), BACKUP_DIR: join(dir, 'backups'), AUDIT_ANCHOR_FILE: join(dir, 'anchor.log'), QUANT_URL: 'http://127.0.0.1:8500', BROWSER_URL: 'http://127.0.0.1:4600', BROWSER_PORT: '4600', PORT: '4500', HOST: '127.0.0.1', WATCHDOG_PORT: '4700', APP_ORIGIN: 'http://localhost:3100' };
const req = createRequire(join(root, 'apps/api/package.json')), { PrismaClient } = req('@prisma/client'), Redis = req('ioredis');
const admin = new PrismaClient({ datasourceUrl: `${pg}/postgres` });
await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${DB}" WITH (FORCE)`); await admin.$executeRawUnsafe(`CREATE DATABASE "${DB}"`); await admin.$disconnect();
const r = new (Redis.default ?? Redis)(env.REDIS_URL); await r.flushdb(); r.disconnect();
execFileSync('npx', ['prisma', 'migrate', 'deploy'], { cwd: join(root, 'apps/api'), env, stdio: 'pipe' });
const kids = [], up = (n, cwd, cmd, args) => { const f = openSync(join(dir, `${n}.log`), 'a'), p = spawn(cmd, args, { cwd: join(root, cwd), env, stdio: ['ignore', f, f], detached: true }); kids.push(p); return p; };
const ready = async (n, u) => { for (let i = 0; i < 150; i++) { if (await fetch(u).then((x) => x.status < 500, () => false)) return; await new Promise((ok) => setTimeout(ok, 200)); } throw new Error(`${n} did not start:\n${readFileSync(join(dir, `${n}.log`), 'utf8').slice(-1500)}`); };
// One origin for the panel, the API and the live channel, as Nginx does on a server.
const port = (u) => (/^\/(api|ws)(\/|\?|$)/.test(u) ? 4500 : 3200);
const front = http.createServer((q, s) => { const x = http.request({ host: '127.0.0.1', port: port(q.url), path: q.url, method: q.method, headers: q.headers }, (a) => { s.writeHead(a.statusCode, a.headers); a.pipe(s); }); x.on('error', () => { s.statusCode = 502; s.end(); }); q.pipe(x); });
front.on('upgrade', (q, sock, head) => { const c = net.connect(port(q.url), '127.0.0.1', () => { c.write(`${q.method} ${q.url} HTTP/1.1\r\n${Object.entries(q.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); c.write(head); sock.pipe(c).pipe(sock); }); c.on('error', () => sock.destroy()); sock.on('error', () => c.destroy()); });
let code = 1;
try {
  up('quant', 'services/quant', process.env.QUANT_PYTHON ?? '.venv/bin/python', ['-m', 'uvicorn', 'gat_quant.app:app', '--port', '8500', '--log-level', 'warning']); up('browser', 'apps/browser-worker', 'node', ['dist/server.js']); up('api', 'apps/api', 'node', ['dist/main.js']); up('web', 'apps/web', 'npx', ['next', 'start', '-H', '127.0.0.1', '-p', '3200']);
  await Promise.all([ready('quant', 'http://127.0.0.1:8500/health'), ready('api', 'http://127.0.0.1:4500/api/health'), ready('web', 'http://127.0.0.1:3200/login')]);
  up('worker', 'apps/api', 'node', ['dist/worker.js']); await new Promise((ok) => front.listen(3100, '127.0.0.1', ok));
  code = 0;
  for (const f of process.argv.slice(2).length ? process.argv.slice(2) : ['first-trade.mjs', 'changes.mjs', 'broker.mjs', 'automation.mjs', 'pages.mjs', 'security.mjs']) {
    const p = spawn('node', [join(import.meta.dirname, f)], { env: { ...env, ORIGIN: 'http://localhost:3100', STATE: join(dir, 'state.json') }, stdio: 'inherit' });
    if (await new Promise((ok) => p.on('exit', ok))) { code = 1; for (const n of ['api', 'worker']) console.log(`--- ${n}\n${readFileSync(join(dir, `${n}.log`), 'utf8').slice(-1200)}`); break; }
  }
} catch (e) { console.error(e.message); }
for (const k of kids) { try { process.kill(-k.pid, 'SIGTERM'); } catch { /* already gone */ } }
front.closeAllConnections?.(); front.close(); await new Promise((ok) => setTimeout(ok, 1200)); rmSync(dir, { recursive: true, force: true }); process.exit(code);
