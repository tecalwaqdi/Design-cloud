import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { createApp, openapi } from './app.js';
import { CoreModule } from './core.module.js';
import { Audit } from './core/audit.service.js';
import { config } from './core/config.js';
import { Db } from './core/prisma.service.js';
import { Vault } from './core/vault.service.js';
import { Halts } from './halt/halt.service.js';
import { Auth } from './identity/auth.service.js';
import { Backups } from './ops/backups.service.js';
import { Seed } from './settings/seed.service.js';

const HELP = `Usage: cli <command>
  halt [reason]        Stop all sending now (file and database). Works without the web panel.
  halt-file-clear      Remove the emergency file. The stop in the panel stays until the owner releases it.
  status               Active stops, unknown orders and service state.
  owner-recover        Set a new owner password and remove the second factor. Needs access to this server.
  audit-verify         Check the whole audit chain.
  backup               Make an encrypted backup.
  restore <file>       Restore a backup. Stop api and worker first; all sending is halted and mandates are revoked.
  rekey <new-key-file> Encrypt every secret with a new master key.
  seed                 Add missing reference data.
  openapi <file>       Write the API description.`;

let piped: string[] | undefined;
async function ask(q: string, hidden = false) {
  if (!process.stdin.isTTY) {
    // Piped answers arrive together, so they are read once and used line by line.
    if (!piped) { let t = ''; for await (const c of process.stdin) t += c; piped = t.split(/\r?\n/); if (piped[piped.length - 1] === '') piped.pop(); }
    if (!piped.length) throw new Error(`No answer was given to: ${q}`);
    console.log(q); return piped.shift()!.trim();
  }
  const out = new Writable({ write(b, _e, cb) { if (!hidden || String(b).includes(q)) process.stdout.write(b); cb(); } });
  const rl = createInterface({ input: process.stdin, output: out, terminal: true });
  const a = await rl.question(q); rl.close(); if (hidden) process.stdout.write('\n');
  return a.trim();
}
async function main() {
  const [cmd, arg, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === 'help') return console.log(HELP);
  if (cmd === 'halt') {
    // The file is written before anything that could fail.
    await mkdir(dirname(config().HALT_FILE), { recursive: true });
    await writeFile(config().HALT_FILE, `${new Date().toISOString()} cli\n`);
    console.log('Stopped: the emergency file is in place.');
  }
  if (cmd === 'halt-file-clear') {
    if ((await ask('Type CLEAR to remove the emergency file: ')) !== 'CLEAR') return console.log('Nothing changed.');
    await rm(config().HALT_FILE, { force: true });
    return console.log('The file is gone. Release the remaining stop from the panel after a reconciliation.');
  }
  if (cmd === 'openapi') {
    const app = await createApp(true); await app.init();
    await writeFile(arg ?? 'openapi.json', JSON.stringify(openapi(app), null, 1) + '\n'); await app.close();
    return console.log('written');
  }
  const app = await NestFactory.createApplicationContext(CoreModule, { logger: ['error'] });
  const trace = randomUUID(), db = app.get(Db);
  try {
    switch (cmd) {
      case 'halt': { const h = await app.get(Halts).activate({ scope: 'ALL', reason: [arg, ...rest].join(' ') || 'إيقاف من السيرفر', cause: 'CLI' }, 'cli', trace); console.log(JSON.stringify(h.result)); break; }
      case 'status': console.log(JSON.stringify({ haltFile: existsSync(config().HALT_FILE), halts: await db.halt.findMany({ where: { releasedAt: null }, select: { scope: true, targetId: true, reason: true, activatedAt: true } }), unknownOrders: await db.order.count({ where: { status: 'UNKNOWN' } }), services: await db.serviceHeartbeat.findMany({ select: { service: true, at: true } }) }, null, 2)); break;
      case 'owner-recover': {
        const o = await db.user.findFirst({ where: { isOwner: true } });
        if (!o) { console.log('There is no owner yet. Open the panel to create one.'); break; }
        const pw = await ask(`New password for ${o.email}: `, true), auth = app.get(Auth);
        await auth.assertPassword(pw);
        await db.user.update({ where: { id: o.id }, data: { passwordHash: await auth.hashPassword(pw), totpEnabled: false, totpSecretEnc: null, failedLogins: 0, lockedUntil: null, status: 'ACTIVE' } });
        await db.recoveryCode.deleteMany({ where: { userId: o.id } });
        await auth.revokeSessions({ userId: o.id });
        await app.get(Audit).log({ traceId: trace, actor: 'cli', action: 'owner.recovered', target: o.id });
        console.log('Done. Sign in and turn the second factor on again.'); break;
      }
      case 'audit-verify': { const r = await app.get(Audit).verify(); console.log(JSON.stringify(r)); if (!r.ok) process.exitCode = 2; break; }
      case 'backup': { const b = await app.get(Backups).create('CLI', 'cli', trace); console.log(b.file, b.verifyOk ? 'verified' : 'NOT VERIFIED'); break; }
      case 'restore': {
        if (!arg || !existsSync(arg)) throw new Error('Give the path of a backup file');
        const alive = await db.serviceHeartbeat.findMany({ where: { at: { gt: new Date(Date.now() - 25_000) } } });
        if (alive.length) throw new Error(`Stop these services first: ${alive.map((a) => a.service).join(', ')}`);
        const o = await db.user.findFirst({ where: { isOwner: true } });
        if (o && !(await app.get(Auth).checkPassword(o, await ask(`Owner password for ${o.email}: `, true)))) throw new Error('Wrong password');
        if ((await ask('Type RESTORE to replace the current database: ')) !== 'RESTORE') { console.log('Nothing changed.'); break; }
        const r = await app.get(Backups).restore(arg, 'cli', trace);
        await app.get(Backups).swap(r.swap);
        console.log(`Restored. Not sent again: ${r.blocked} waiting orders. Unknown: ${r.unknown}. Mandates revoked: ${r.mandates}.\nThe previous database is kept as ${r.swap.keep}.\nNext: start the services, reconcile every account, then remove the emergency file and release the stop.`);
        break;
      }
      case 'rekey': {
        if (!arg) throw new Error('Give a path for the new key file');
        if (existsSync(arg)) throw new Error('That file exists already');
        const k = randomBytes(32); await writeFile(arg, k.toString('base64') + '\n'); await chmod(arg, 0o600);
        await app.get(Vault).rekey(k);
        await app.get(Audit).log({ traceId: trace, actor: 'cli', action: 'vault.rekeyed' });
        console.log(`Done. Point MASTER_KEY_FILE at ${arg} and restart every service. Keep the old key: older backups need it.`); break;
      }
      case 'seed': await app.get(Seed).run(); console.log('ok'); break;
      default: console.log(HELP); process.exitCode = 1;
    }
  } finally { await app.close().catch(() => undefined); }
}
main().then(() => process.exit(), (e) => { console.error(e?.code ?? e?.message ?? e, e?.detail ?? ''); process.exit(1); });
