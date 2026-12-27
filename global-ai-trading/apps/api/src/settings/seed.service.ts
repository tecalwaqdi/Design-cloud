import { Injectable } from '@nestjs/common';
import { Db } from '../core/prisma.service.js';
import { canonical, sha256 } from '../domain/crypto.js';
import { SYSTEM_ROLES } from '../domain/permissions.js';
import { SERVICES } from '../identity/authz.service.js';
import { BROKERS, DEMO_RULES, EXCHANGES, FX, INSTRUMENTS, JOBS } from './seed-data.js';

@Injectable()
export class Seed {
  constructor(private db: Db) {}
  /** Reference data. Safe to repeat: rows the owner changed are left alone, except built-in roles and services. */
  async run() {
    await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7101::bigint)`;
      for (const r of SYSTEM_ROLES) await tx.role.upsert({ where: { key: r.key }, create: { ...r, system: true }, update: { permissions: r.permissions } });
      for (const [id, permissions] of Object.entries(SERVICES)) await tx.serviceIdentity.upsert({ where: { id }, create: { id, permissions }, update: { permissions } });
      await tx.exchange.createMany({ data: EXCHANGES as any, skipDuplicates: true });
      await tx.instrument.createMany({ data: INSTRUMENTS as any, skipDuplicates: true });
      for (const b of BROKERS) await tx.brokerProfile.upsert({ where: { id: b.id }, create: b as any, update: {} });
      await tx.fxRate.createMany({ data: FX.map(([base, quote, rate, source, status]) => ({ base, quote, rate, source, status, at: new Date() })), skipDuplicates: true });
      await tx.dataSource.createMany({ data: [{ id: 'SIM', name: 'بيانات تعليمية', priority: 9 }, { id: 'ALPACA_IEX', name: 'Alpaca IEX', priority: 1, subscription: 'IEX', enabled: false }, { id: 'CSV', name: 'ملفات مستوردة', priority: 8 }], skipDuplicates: true });
      await tx.jobDefinition.createMany({ data: JOBS.map(([key, labelAr, label, everySec, retrySafe]) => ({ key, labelAr, label, everySec, retrySafe })), skipDuplicates: true });
      await tx.featureFlag.createMany({ data: [
        { key: 'agents', label: 'الوكلاء', envs: ['SIMULATION', 'PAPER', 'LIVE'], roles: ['*'] }, { key: 'browser', label: 'التحكم بالمتصفح', envs: ['PAPER', 'LIVE'], roles: ['*'] }, { key: 'faults', label: 'تدريبات الأعطال في المحاكي', envs: ['SIMULATION'], roles: ['OWNER'] },
      ], skipDuplicates: true });
      if (!(await tx.strategy.count({ where: { educational: true } }))) {
        await tx.strategy.create({ data: { name: 'مثال تعليمي: تقاطع المتوسطات', description: 'يوضح انتقال الإشارة إلى أمر ونتيجة داخل المحاكاة فقط. ليس توصية ولا يصلح لحساب حقيقي.', educational: true, createdBy: 'system', versions: { create: { version: 1, rules: DEMO_RULES, contentHash: sha256(canonical(DEMO_RULES)), createdBy: 'system' } } } });
      }
    });
  }
}
