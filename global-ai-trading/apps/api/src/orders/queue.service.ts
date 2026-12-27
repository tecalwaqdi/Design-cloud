import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { Queue } from 'bullmq';
import { config } from '../core/config.js';

export const queueName = (env: TradingEnv) => `orders-${env.toLowerCase()}`;
export const redisOpts = () => { const u = new URL(config().REDIS_URL); return { host: u.hostname, port: Number(u.port || 6379), password: u.password || undefined, db: Number(u.pathname.slice(1) || 0) }; };
/** One queue per environment. A worker is started for exactly one environment and never sees another queue. */
@Injectable()
export class OrderQueue implements OnModuleDestroy {
  private q = new Map<string, Queue>();
  get(env: TradingEnv) {
    let q = this.q.get(env);
    if (!q) {
      q = new Queue(queueName(env), { connection: { ...redisOpts(), enableOfflineQueue: false, maxRetriesPerRequest: 1 } });
      q.on('error', () => undefined);
      this.q.set(env, q);
    }
    return q;
  }
  /** The database row is the truth. If Redis is down the sweeper queues the order later; nothing is lost or doubled. */
  async push(env: TradingEnv, orderId: string) {
    // attempts: 1. Sending an order is never retried by the queue.
    try { await this.get(env).add('dispatch', { orderId, env }, { jobId: orderId, attempts: 1, removeOnComplete: true, removeOnFail: true }); return true; }
    catch { return false; }
  }
  async onModuleDestroy() { await Promise.all([...this.q.values()].map((q) => q.close().catch(() => undefined))); }
}
