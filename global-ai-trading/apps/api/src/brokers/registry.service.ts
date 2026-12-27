import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Account, BrokerConnection, TradingEnv } from '@prisma/client';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { BrokerAdapter } from './adapter.js';
import { AlpacaPaperAdapter } from './adapters/alpaca.adapter.js';
import { IbkrAdapter } from './adapters/ibkr.adapter.js';
import { McpReadAdapter } from './adapters/mcp.adapter.js';
import { PendingAdapter } from './adapters/pending.adapter.js';
import { FeeModel, SimAdapter } from './adapters/sim.adapter.js';

/** Which environments each adapter can ever serve. Alpaca has no LIVE entry on purpose. */
export const ADAPTER_ENVS: Record<string, TradingEnv[]> = { SIM: ['SIMULATION'], ALPACA: ['PAPER'], IBKR: ['PAPER', 'LIVE'], MCP: ['PAPER', 'LIVE'], PENDING: ['PAPER', 'LIVE'] };
export type Purpose = 'read' | 'trade';

@Injectable()
export class Brokers implements OnModuleDestroy {
  private pool = new Map<string, BrokerAdapter>();
  constructor(private db: Db, private vault: Vault) {}

  async adapter(c: BrokerConnection, purpose: Purpose, env: TradingEnv, account?: Account): Promise<BrokerAdapter> {
    if (c.env !== env) throw new AppError('ENV_MISMATCH', 403, { connection: c.env, requested: env });
    const profile = await this.db.brokerProfile.findUniqueOrThrow({ where: { id: c.brokerId } });
    const key = c.method === 'MCP' ? 'MCP' : c.method === 'MANUAL' || c.method === 'BROWSER' ? 'PENDING' : profile.adapterKey;
    if (!(ADAPTER_ENVS[key] ?? []).includes(env)) throw new AppError('ENV_NOT_SUPPORTED', 403, { adapter: key, env });
    if (['DISABLED', 'DELETED'].includes(c.status)) throw new AppError('CONNECTION_DISABLED', 409);
    const secret = () => (purpose === 'trade' ? this.vault.use(c.tradeSecretId, 'executor', env) : this.vault.use(c.readSecretId ?? c.tradeSecretId, 'broker-sync', env));
    return this.build(key, c, purpose, env, account, secret);
  }

  protected async build(key: string, c: BrokerConnection, purpose: Purpose, env: TradingEnv, account: Account | undefined, secret: () => Promise<Record<string, string>>): Promise<BrokerAdapter> {
    const cfg = c.config as any;
    switch (key) {
      case 'SIM': return new SimAdapter(this.db, account?.externalId ?? cfg.simAccountId, (account?.feeModel ?? {}) as FeeModel);
      case 'ALPACA': { const s = await secret(); return new AlpacaPaperAdapter({ keyId: s.keyId, secretKey: s.secretKey }); }
      case 'IBKR': {
        const k = `${c.id}:${env}`;
        if (!this.pool.has(k)) this.pool.set(k, new IbkrAdapter({ host: cfg.host ?? '127.0.0.1', port: Number(cfg.port ?? 4002), clientId: Number(cfg.clientId ?? 71) + (process.env.GAT_PROCESS === 'worker' ? 1 : 0), env: env as 'PAPER' | 'LIVE' }));
        return this.pool.get(k)!;
      }
      case 'MCP': { const s = c.readSecretId ? await secret() : {}; return new McpReadAdapter(cfg.url, (s as any).token, cfg.allowTools ?? []); }
      default: return new PendingAdapter(key, cfg.reason ?? 'لا توجد واجهة تنفيذ موثقة ومتاحة لهذا الحساب. استخدم التنفيذ اليدوي لدى الوسيط.');
    }
  }
  async forAccount(accountId: string, purpose: Purpose) {
    const a = await this.db.account.findUniqueOrThrow({ where: { id: accountId }, include: { connection: true } });
    return { account: a, connection: a.connection, adapter: await this.adapter(a.connection, purpose, a.env, a) };
  }
  onModuleDestroy() { for (const a of this.pool.values()) a.close?.(); }
}
