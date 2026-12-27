import { Injectable } from '@nestjs/common';
import { Db } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { redactText } from '../domain/redact.js';
import { TEMPLATES } from './templates.js';

const fill = (t: string, v: Record<string, unknown>) => t.replace(/\{(\w+)\}/g, (_m, k) => redactText(String(v[k] ?? '—')).slice(0, 300));

/** Stores a notification and queues its deliveries. It never throws: a failed message must not disturb an order. */
@Injectable()
export class Notifier {
  constructor(private db: Db, private bus: RedisBus) {}
  async emit(event: string, vars: Record<string, unknown> = {}, o: { accountId?: string; link?: string } = {}) {
    try {
      const d = TEMPLATES[event];
      const t = await this.db.notificationTemplate.findUnique({ where: { event } });
      const priority = t?.priority ?? d?.p ?? 2;
      const channels = await this.db.notificationChannel.findMany({ where: { enabled: true, minPriority: { lte: priority } } });
      const n = await this.db.notification.create({
        data: { event, priority, title: fill(t?.titleAr ?? d?.ar[0] ?? event, vars), body: fill(t?.bodyAr ?? d?.ar[1] ?? '', vars), titleEn: fill(t?.titleEn ?? d?.en[0] ?? event, vars), bodyEn: fill(t?.bodyEn ?? d?.en[1] ?? '', vars), accountId: o.accountId, link: o.link ?? null,
          deliveries: { create: channels.map((c) => ({ channelId: c.id, status: 'PENDING' })) } },
      });
      this.bus.publish({ type: 'notification', accountId: o.accountId, data: { id: n.id, title: n.title, titleEn: n.titleEn, priority } });
      return n;
    } catch (e) { console.error('notification failed', (e as Error).message); return null; }
  }
}
