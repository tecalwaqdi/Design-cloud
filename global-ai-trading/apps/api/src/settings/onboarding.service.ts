import { Injectable } from '@nestjs/common';
import { Db } from '../core/prisma.service.js';

/** "Start trading" (section 02). Finished steps are read from what really exists, never from a click. */
@Injectable()
export class Onboarding {
  constructor(private db: Db) {}
  async state(userId: string) {
    const row = await this.db.onboarding.upsert({ where: { userId }, create: { userId }, update: {} });
    const data = row.data as any;
    const acc = data.accountId ? await this.db.account.findUnique({ where: { id: data.accountId }, include: { connection: true, limits: true } }) : null;
    const ins = data.instrumentId ? await this.db.instrument.findUnique({ where: { id: data.instrumentId } }) : null;
    const filled = async (side: 'BUY' | 'SELL') => (acc && ins ? !!(await this.db.order.count({ where: { accountId: acc.id, instrumentId: ins.id, side, status: 'FILLED' } })) : false);
    const profile = !!(await this.db.setting.findUnique({ where: { key: 'general.profile' } }));
    const [bought, sold] = [await filled('BUY'), await filled('SELL')];
    const s = (key: string, done: boolean, blocked: string | null = null) => ({ key, done, blocked });
    const steps = [
      s('ACCOUNT', !!acc), s('PROFILE', profile), s('MARKET', !!ins && !!acc, acc ? null : 'اختر الحساب أولاً'), s('CONNECTION', !!acc && acc.connection.status === 'OK' && !!data.checkedAt, acc?.connection.statusReason ?? null),
      s('RISK', !!acc?.limits && !!data.limitsConfirmed, acc && !acc.limits ? 'فعّل التداول التجريبي لهذا الحساب أولاً' : null), s('BUY', bought, acc?.readOnly ? 'الحساب للقراءة فقط' : null), s('SELL', sold, bought ? null : 'يلزم تنفيذ شراء أولاً'), s('REPORT', !!data.reportSeen, sold ? null : 'أكمل البيع أولاً')];
    const next = steps.findIndex((x) => !x.done);
    return { steps, next: next < 0 ? null : steps[next].key, complete: next < 0, data, account: acc && { id: acc.id, name: acc.name, env: acc.env, readOnly: acc.readOnly, currency: acc.baseCurrency }, instrument: ins };
  }
  async save(userId: string, patch: Record<string, unknown>) {
    const row = await this.db.onboarding.upsert({ where: { userId }, create: { userId }, update: {} });
    await this.db.onboarding.update({ where: { userId }, data: { data: { ...(row.data as object), ...patch } as any } });
    return this.state(userId);
  }
}
