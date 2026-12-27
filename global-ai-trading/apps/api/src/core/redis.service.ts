import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { config } from './config.js';

export interface LiveEvent { type: string; accountId?: string; data?: unknown }

@Injectable()
export class RedisBus implements OnModuleDestroy {
  readonly client = new Redis(config().REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false, retryStrategy: (n: number) => Math.min(n * 200, 3000) });
  private sub?: Redis;
  constructor() { this.client.on('error', () => undefined); }

  /** Live updates are cosmetic: a failure here never affects trading. */
  publish(e: LiveEvent) {
    this.client.publish('gat:events', JSON.stringify(e, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))).catch(() => undefined);
  }
  subscribe(fn: (e: LiveEvent) => void) {
    this.sub = new Redis(config().REDIS_URL, { maxRetriesPerRequest: null });
    this.sub.on('error', () => undefined);
    this.sub.subscribe('gat:events').catch(() => undefined);
    this.sub.on('message', (_c, m) => { try { fn(JSON.parse(m)); } catch { /* malformed event */ } });
  }
  async ok() { try { return (await this.client.ping()) === 'PONG'; } catch { return false; } }

  private mem = new Map<string, { n: number; until: number }>();
  /** Fixed window limiter. Falls back to process memory if Redis is down, so limits never disappear. */
  async hit(key: string, windowSec: number): Promise<number> {
    try {
      const r = await this.client.multi().incr(key).expire(key, windowSec, 'NX').exec();
      return Number(r?.[0]?.[1] ?? 1);
    } catch {
      const now = Date.now();
      if (this.mem.size > 10_000) this.mem.clear();
      const e = this.mem.get(key);
      if (!e || e.until < now) { this.mem.set(key, { n: 1, until: now + windowSec * 1000 }); return 1; }
      return ++e.n;
    }
  }
  async onModuleDestroy() { this.client.disconnect(); this.sub?.disconnect(); }
}
