import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { spawn } from 'node:child_process';
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, open, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Settings } from '../settings/settings.service.js';
import { Notifier } from '../notify/notifier.service.js';

const MAGIC = Buffer.from('GATB1');
const key = () => Buffer.from(hkdfSync('sha256', config().masterKey, 'gat', 'backup', 32));
const pg = (database?: string) => {
  const u = new URL(config().DATABASE_URL);
  return { ...process.env, PGHOST: u.hostname, PGPORT: u.port || '5432', PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password), PGDATABASE: database ?? u.pathname.slice(1) };
};
const urlFor = (database: string) => { const u = new URL(config().DATABASE_URL); u.pathname = `/${database}`; return u.toString(); };
const quoted = (n: string) => { if (!/^[a-z0-9_]{1,60}$/i.test(n)) throw new Error('bad database name'); return `"${n}"`; };

async function sha(file: string) { const h = createHash('sha256'); for await (const c of createReadStream(file)) h.update(c); return h.digest('hex'); }
function finished(p: ReturnType<typeof spawn>, name: string) {
  let err = '';
  p.stderr?.on('data', (d) => (err = (err + d).slice(-500)));
  return new Promise<void>((ok, no) => { p.on('error', no); p.on('close', (c) => (c === 0 ? ok() : no(new Error(`${name} exited with ${c}: ${err}`)))); });
}

/** Encrypted database copies. The key comes from the master key, which is never inside a copy. */
@Injectable()
export class Backups {
  constructor(private db: Db, private audit: Audit, private settings: Settings, private notify: Notifier) {}
  list() { return this.db.backup.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }).then((l) => l.map((b) => ({ ...b, sizeBytes: Number(b.sizeBytes), file: basename(b.file) }))); }

  async create(trigger: string, actor: string, traceId: string) {
    const dir = config().BACKUP_DIR;
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const file = join(dir, `gat-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}.dump.enc`), tmp = `${file}.part`;
    try {
      const p = spawn('pg_dump', ['--format=custom', '--no-owner'], { env: pg(), stdio: ['ignore', 'pipe', 'pipe'] });
      const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
      await writeFile(tmp, Buffer.concat([MAGIC, iv]), { mode: 0o600 });
      await Promise.all([finished(p, 'pg_dump'), pipeline(p.stdout!, c, createWriteStream(tmp, { flags: 'a' }))]);
      await writeFile(tmp, c.getAuthTag(), { flag: 'a' });
      await rename(tmp, file);
      const row = await this.db.backup.create({ data: { file, sizeBytes: BigInt((await stat(file)).size), sha256: await sha(file), trigger } });
      await this.audit.log({ traceId, actor, action: 'backup.create', target: row.id, data: { file: basename(file), sha256: row.sha256 } });
      const v = await this.verify(row.id);
      await this.prune();
      return { ...v, sizeBytes: Number(v.sizeBytes) };
    } catch (e: any) {
      await rm(tmp, { force: true });
      await this.notify.emit('backup.failed', { detail: String(e?.message).slice(0, 200) }, { link: '/database' });
      throw new AppError('BACKUP_FAILED', 500, String(e?.message).slice(0, 300));
    }
  }
  /** Decrypts to a file only after nothing was changed: GCM authentication fails on a single altered byte. */
  private async decrypt(file: string, out: string) {
    const size = (await stat(file)).size, fh = await open(file, 'r');
    try {
      const head = Buffer.alloc(17), tag = Buffer.alloc(16);
      await fh.read(head, 0, 17, 0); await fh.read(tag, 0, 16, size - 16);
      if (!head.subarray(0, 5).equals(MAGIC)) throw new Error('not a backup of this platform');
      const d = createDecipheriv('aes-256-gcm', key(), head.subarray(5));
      d.setAuthTag(tag);
      await pipeline(createReadStream(file, { start: 17, end: size - 17 }), d, createWriteStream(out, { mode: 0o600 }));
    } finally { await fh.close(); }
  }
  private async withPlain<T>(file: string, fn: (plain: string) => Promise<T>) {
    const tmp = join(dirname(file), `.${randomBytes(6).toString('hex')}.tmp`);
    try { await this.decrypt(file, tmp); return await fn(tmp); } finally { await rm(tmp, { force: true }); }
  }
  async verify(id: string) {
    const b = await this.db.backup.findUnique({ where: { id } });
    if (!b) throw notFound('backup');
    let ok = false;
    try { ok = (await sha(b.file)) === b.sha256 && (await this.withPlain(b.file, async (p) => { await finished(spawn('pg_restore', ['--list', p], { stdio: ['ignore', 'ignore', 'pipe'] }), 'pg_restore'); return true; })); } catch { ok = false; }
    if (!ok) await this.notify.emit('backup.failed', { detail: `النسخة ${basename(b.file)} تالفة أو مفقودة` }, { link: '/database' });
    return this.db.backup.update({ where: { id }, data: { verifiedAt: new Date(), verifyOk: ok } });
  }

  private async load(file: string, database: string) {
    await this.db.$executeRawUnsafe(`CREATE DATABASE ${quoted(database)}`);
    await this.withPlain(file, (p) => finished(spawn('pg_restore', ['--no-owner', '--exit-on-error', '--dbname', database, p], { env: pg(database), stdio: ['ignore', 'ignore', 'pipe'] }), 'pg_restore'));
    return new PrismaClient({ datasourceUrl: urlFor(database) });
  }
  /** Restores into a throw-away database, checks it and removes it. Nothing there can reach a broker. */
  async restoreTest(id: string, actor: string, traceId: string) {
    const b = await this.db.backup.findUnique({ where: { id } });
    if (!b) throw notFound('backup');
    const name = `gat_restoretest_${randomBytes(5).toString('hex')}`, t = Date.now();
    let result: any;
    try {
      const db = await this.load(b.file, name);
      try {
        const audit = await new Audit(db as unknown as Db).verify();
        result = { ok: audit.ok, auditChain: audit, users: await db.user.count(), accounts: await db.account.count(), orders: await db.order.count(), executions: await db.execution.count(), ms: Date.now() - t };
      } finally { await db.$disconnect(); }
    } catch (e: any) { result = { ok: false, error: String(e?.message).slice(0, 300) }; }
    finally { await this.db.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${quoted(name)} WITH (FORCE)`); }
    const r = await this.db.backup.update({ where: { id }, data: result.ok ? { restoreTestedAt: new Date(), restoreTestResult: result } : { restoreTestResult: result } });
    await this.audit.log({ traceId, actor, action: 'backup.restore_test', target: id, data: result });
    return { ...r, sizeBytes: Number(r.sizeBytes) };
  }

  /**
   * The real restore. Run from the server command line after the owner signs in again there.
   * The copy is made harmless first: no order can leave, no mandate or live switch survives, and rights that were
   * withdrawn after the copy was taken stay withdrawn. The database in use is renamed and kept.
   */
  async restore(file: string, actor: string, traceId: string) {
    const current = new URL(config().DATABASE_URL).pathname.slice(1), stamp = Date.now();
    await mkdir(dirname(config().HALT_FILE), { recursive: true });
    await writeFile(config().HALT_FILE, `restore ${new Date().toISOString()}\n`);
    const gone = { secrets: (await this.db.secret.findMany({ where: { disabledAt: { not: null } }, select: { id: true } })).map((x) => x.id), live: (await this.db.secret.findMany({ select: { id: true } })).map((x) => x.id), users: (await this.db.user.findMany({ where: { status: { not: 'ACTIVE' } }, select: { id: true } })).map((x) => x.id), grants: (await this.db.roleGrant.findMany({ where: { revokedAt: { not: null } }, select: { id: true } })).map((x) => x.id), stratRetired: (await this.db.strategyVersion.findMany({ where: { status: 'RETIRED' }, select: { id: true } })).map((x) => x.id) };
    const name = `gat_restored_${stamp}`;
    const db = await this.load(file, name);
    try {
      const now = new Date();
      const blocked = await db.order.updateMany({ where: { status: { in: ['DRAFT', 'PENDING_APPROVAL', 'QUEUED'] } }, data: { status: 'BLOCKED', statusReason: 'RESTORED_COPY' } });
      const unknown = await db.order.updateMany({ where: { status: 'SENDING' }, data: { status: 'UNKNOWN', statusReason: 'RESTORED_COPY' } });
      await db.riskReservation.deleteMany({ where: { orderId: { in: (await db.order.findMany({ where: { status: 'BLOCKED' }, select: { id: true } })).map((o) => o.id) } } });
      const mandates = await db.mandate.updateMany({ where: { status: { not: 'REVOKED' } }, data: { status: 'REVOKED', statusReason: 'RESTORED_COPY', revokedAt: now, revokedBy: actor } });
      await db.account.updateMany({ data: { readOnly: true, liveEnabledAt: null, liveEnabledBy: null, lastReconcileOk: false } });
      await db.session.updateMany({ where: { revokedAt: null }, data: { revokedAt: now } });
      await db.secret.updateMany({ where: { OR: [{ id: { in: gone.secrets } }, { id: { notIn: gone.live } }] }, data: { disabledAt: now, ciphertext: '' } });
      await db.user.updateMany({ where: { id: { in: gone.users }, isOwner: false }, data: { status: 'DISABLED' } });
      await db.roleGrant.updateMany({ where: { id: { in: gone.grants } }, data: { revokedAt: now } });
      await db.strategyVersion.updateMany({ where: { id: { in: gone.stratRetired } }, data: { status: 'RETIRED' } });
      await db.halt.create({ data: { scope: 'ALL', targetId: '*', kind: 'FULL', cause: 'RESTORE', reason: 'استعادة نسخة احتياطية: طابق الحسابات ثم استأنف', activatedBy: actor } });
      await new Audit(db as unknown as Db).log({ traceId, actor, action: 'system.restored', data: { file: basename(file), blockedOrders: blocked.count, unknownOrders: unknown.count, revokedMandates: mandates.count, previousDatabase: `${current}_before_${stamp}` } });
      return { swap: { current, restored: name, keep: `${current}_before_${stamp}` }, blocked: blocked.count, unknown: unknown.count, mandates: mandates.count };
    } finally { await db.$disconnect(); }
  }
  /** Exchanges the two databases through the maintenance database. Every service must be stopped. */
  async swap(s: { current: string; restored: string; keep: string }) {
    await this.db.$disconnect();
    const admin = new PrismaClient({ datasourceUrl: urlFor('postgres') });
    try {
      for (const n of [s.current, s.restored]) await admin.$executeRaw`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = ${n} AND pid <> pg_backend_pid()`;
      await admin.$executeRawUnsafe(`ALTER DATABASE ${quoted(s.current)} RENAME TO ${quoted(s.keep)}`);
      await admin.$executeRawUnsafe(`ALTER DATABASE ${quoted(s.restored)} RENAME TO ${quoted(s.current)}`);
    } finally { await admin.$disconnect(); }
  }
  /** Keeps the newest copies. The latest one that passed a restore test is always kept. */
  async prune() {
    const keep = (await this.settings.get('retention.policy')).backupsKept;
    const rows = await this.db.backup.findMany({ where: { prunedAt: null }, orderBy: { createdAt: 'desc' } });
    const proven = rows.find((r) => r.restoreTestedAt)?.id;
    for (const r of rows.slice(keep)) if (r.id !== proven) { await rm(r.file, { force: true }); await this.db.backup.update({ where: { id: r.id }, data: { prunedAt: new Date() } }); }
  }
}
