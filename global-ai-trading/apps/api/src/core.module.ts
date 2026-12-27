import { Global, Module } from '@nestjs/common';
import { Books } from './accounting/books.service.js';
import { Reconciler } from './accounting/reconcile.service.js';
import { Connections } from './brokers/connections.service.js';
import { BrokerStreams } from './brokers/streams.service.js';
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

import { Agents } from './ai/agents.service.js';
import { AiGateway } from './ai/gateway.service.js';
import { Directory } from './brokers/directory.service.js';
import { BrowserService } from './browser/browser.service.js';
import { AuditQuery } from './core/audit-query.service.js';
import { CancelPending } from './halt/cancel-pending.service.js';
import { Users } from './identity/users.service.js';
import { Catalog } from './markets/catalog.service.js';
import { Sender } from './notify/sender.service.js';
import { Backups } from './ops/backups.service.js';
import { Jobs } from './ops/jobs.service.js';
import { SystemService } from './ops/system.service.js';
import { Reports } from './reports/reports.service.js';
import { RiskLimitsService, ModesService, RiskMonitor } from './risk/limits.service.js';
import { Features } from './settings/features.service.js';
import { Onboarding } from './settings/onboarding.service.js';

const services = [Db, RedisBus, Audit, Vault, Settings, Seed, Notifier, Auth, Authz, Halts, Fx, MarketData, Brokers, BrokerStreams, Books, Risk, OrderQueue, Orders, Executor, Reconciler, Connections, Quant, Strategies, Mandates, StrategyRunner,
  Agents, AiGateway, Directory, BrowserService, AuditQuery, CancelPending, Users, Catalog, Sender, Backups, Jobs, SystemService, Reports, RiskLimitsService, ModesService, RiskMonitor, Features, Onboarding];
@Global()
@Module({ providers: services, exports: services })
export class CoreModule {}
