import { Global, Module } from '@nestjs/common';
import { Books } from './accounting/books.service.js';
import { Reconciler } from './accounting/reconcile.service.js';
import { Connections } from './brokers/connections.service.js';
import { Brokers } from './brokers/registry.service.js';
import { Audit } from './core/audit.service.js';
import { Db } from './core/prisma.service.js';
import { RedisBus } from './core/redis.service.js';
import { Vault } from './core/vault.service.js';
import { Halts } from './halt/halt.service.js';
import { Auth } from './identity/auth.service.js';
import { Authz } from './identity/authz.service.js';
import { Fx } from './markets/fx.service.js';
import { MarketData } from './markets/market-data.service.js';
import { Notifier } from './notify/notifier.service.js';
import { Executor } from './orders/executor.service.js';
import { Orders } from './orders/orders.service.js';
import { OrderQueue } from './orders/queue.service.js';
import { Risk } from './risk/risk.service.js';
import { Seed } from './settings/seed.service.js';
import { Settings } from './settings/settings.service.js';
import { Mandates } from './strategies/mandates.service.js';
import { Quant } from './strategies/quant.client.js';
import { StrategyRunner } from './strategies/runner.service.js';
import { Strategies } from './strategies/strategies.service.js';

const services = [Db, RedisBus, Audit, Vault, Settings, Seed, Notifier, Auth, Authz, Halts, Fx, MarketData, Brokers, Books, Risk, OrderQueue, Orders, Executor, Reconciler, Connections, Quant, Strategies, Mandates, StrategyRunner];
@Global()
@Module({ providers: services, exports: services })
export class CoreModule {}
