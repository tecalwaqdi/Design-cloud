import { Injectable } from '@nestjs/common';
import { Db } from '../core/prisma.service.js';
import { Orders } from '../orders/orders.service.js';

/** A separate action from the stop itself. It reports what the broker confirmed, order by order. */
@Injectable()
export class CancelPending {
  constructor(private db: Db, private orders: Orders) {}
  async run(i: { accountIds: string[] | '*'; includeProtective: boolean }, actor: string, traceId: string) {
    const list = await this.db.order.findMany({ where: { ...(i.accountIds === '*' ? {} : { accountId: { in: i.accountIds } }), status: { in: ['PENDING_APPROVAL', 'QUEUED', 'SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } }, include: { instrument: true, account: true }, orderBy: { createdAt: 'asc' } });
    const out: { id: string; symbol: string; account: string; protective: boolean; result: 'CANCELED' | 'CANCEL_REQUESTED' | 'KEPT_PROTECTIVE' | 'UNKNOWN' | 'UNCONFIRMED' | 'FAILED'; detail?: string }[] = [];
    for (const o of list) {
      const base = { id: o.id, symbol: o.instrument.symbol, account: o.account.name, protective: o.protective };
      if (o.protective && !i.includeProtective) { out.push({ ...base, result: 'KEPT_PROTECTIVE' }); continue; }
      if (o.status === 'UNKNOWN' || o.status === 'SENDING') { out.push({ ...base, result: 'UNKNOWN', detail: 'راجع الوسيط مباشرة' }); continue; }
      try {
        const r = await this.orders.cancel(o.id, actor, traceId, { allowProtective: i.includeProtective });
        out.push({ ...base, result: r.status === 'CANCELED' ? 'CANCELED' : 'CANCEL_REQUESTED' });
      } catch (e: any) { out.push({ ...base, result: e?.code === 'CANCEL_UNCONFIRMED' ? 'UNCONFIRMED' : 'FAILED', detail: e?.code ?? e?.message }); }
    }
    return out;
  }
}
