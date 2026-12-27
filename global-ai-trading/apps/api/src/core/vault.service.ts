import { Injectable } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { config } from './config.js';
import { AppError, notFound } from './errors.js';
import { Audit } from './audit.service.js';
import { Db } from './prisma.service.js';
import { open, seal } from '../domain/crypto.js';

export type SecretKind = 'BROKER_READ' | 'BROKER_TRADE' | 'MARKET_DATA' | 'AI' | 'NOTIFY';
export const KIND_SERVICES: Record<SecretKind, string[]> = {
  BROKER_READ: ['broker-sync'], BROKER_TRADE: ['broker-sync', 'executor'], MARKET_DATA: ['market-data'], AI: ['ai-gateway'], NOTIFY: ['notifier'],
};
const pub = { id: true, name: true, kind: true, env: true, allowedServices: true, version: true, hint: true, canTransfer: true, createdAt: true, rotatedAt: true, lastUsedAt: true, lastTestAt: true, lastTestResult: true, disabledAt: true } as const;

/** Encrypted secret store. Values go in, and only named services ever get them back. */
@Injectable()
export class Vault {
  constructor(private db: Db, private audit: Audit) {}
  list() { return this.db.secret.findMany({ select: pub, orderBy: { createdAt: 'desc' } }); }

  async create(i: { name: string; kind: SecretKind; env?: TradingEnv | null; values: Record<string, string>; canTransfer?: boolean }, actor: string, traceId: string) {
    if (i.kind.startsWith('BROKER') && !i.env) throw new AppError('SECRET_ENV_REQUIRED');
    // A key that can move money can not be isolated by this platform, so it is never usable for trading.
    if (i.kind === 'BROKER_TRADE' && i.canTransfer) throw new AppError('SECRET_ALLOWS_TRANSFER', 422);
    const row = await this.db.secret.create({
      data: { name: i.name, kind: i.kind, env: i.env ?? null, allowedServices: KIND_SERVICES[i.kind], ciphertext: '', hint: Object.keys(i.values).join(', '), canTransfer: !!i.canTransfer, createdBy: actor },
    });
    await this.db.secret.update({ where: { id: row.id }, data: { ciphertext: seal(config().masterKey, JSON.stringify(i.values), row.id) } });
    await this.audit.log({ traceId, actor, action: 'secret.create', target: row.id, env: i.env, data: { name: i.name, kind: i.kind } });
    return this.db.secret.findUnique({ where: { id: row.id }, select: pub });
  }

  async rotate(id: string, values: Record<string, string>, actor: string, traceId: string) {
    const s = await this.db.secret.update({ where: { id }, data: { ciphertext: seal(config().masterKey, JSON.stringify(values), id), version: { increment: 1 }, rotatedAt: new Date(), hint: Object.keys(values).join(', '), lastTestAt: null, lastTestResult: null }, select: pub });
    await this.audit.log({ traceId, actor, action: 'secret.rotate', target: id, data: { version: s.version } });
    return s;
  }

  async revoke(id: string, actor: string, traceId: string) {
    // The ciphertext is destroyed, not only hidden.
    const s = await this.db.secret.update({ where: { id }, data: { disabledAt: new Date(), ciphertext: '' }, select: pub });
    await this.audit.log({ traceId, actor, action: 'secret.revoke', target: id });
    return s;
  }

  /** The only way to read a secret. The service must be on its list and the environment must match exactly. */
  async use(id: string | null | undefined, service: string, env?: TradingEnv): Promise<Record<string, string>> {
    if (!id) throw new AppError('SECRET_MISSING', 409);
    const s = await this.db.secret.findUnique({ where: { id } });
    if (!s) throw notFound('secret');
    if (s.disabledAt) throw new AppError('SECRET_DISABLED', 409);
    if (!s.allowedServices.includes(service)) throw new AppError('SECRET_SERVICE_DENIED', 403, { service });
    if (env && s.env !== env) throw new AppError('SECRET_ENV_MISMATCH', 403, { secret: s.env, requested: env });
    await this.db.secret.update({ where: { id }, data: { lastUsedAt: new Date() } });
    return JSON.parse(open(config().masterKey, s.ciphertext, s.id));
  }
  sealField(v: string, aad: string) { return seal(config().masterKey, v, aad); }
  openField(v: string, aad: string) { return open(config().masterKey, v, aad); }

  /** Re-encrypts everything with a new master key. Run from the server CLI, never from the web. */
  async rekey(newKey: Buffer) {
    await this.db.$transaction(async (tx) => {
      for (const s of await tx.secret.findMany({ where: { disabledAt: null } }))
        await tx.secret.update({ where: { id: s.id }, data: { ciphertext: seal(newKey, open(config().masterKey, s.ciphertext, s.id), s.id), keyVersion: { increment: 1 } } });
      for (const u of await tx.user.findMany({ where: { totpSecretEnc: { not: null } } }))
        await tx.user.update({ where: { id: u.id }, data: { totpSecretEnc: seal(newKey, open(config().masterKey, u.totpSecretEnc!, u.id), u.id) } });
    });
  }
}
