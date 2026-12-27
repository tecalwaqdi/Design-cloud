import { Injectable, OnModuleDestroy } from '@nestjs/common';
import WebSocket from 'ws';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';

/** Paper only, a constant like the REST host. https://docs.alpaca.markets/docs/websocket-streaming */
const PAPER_STREAM = 'wss://paper-api.alpaca.markets/stream';
interface S { ws: WebSocket; state: 'CONNECTING' | 'LIVE' | 'REFUSED' | 'DOWN'; tries: number; next: number; timer?: NodeJS.Timeout }

/**
 * Order news pushed by the broker. A message is only a reason to ask the broker again over REST: nothing in it is
 * booked, so a lost, repeated or false message cannot change the books. Polling goes on when the stream is down.
 */
@Injectable()
export class BrokerStreams implements OnModuleDestroy {
  private live = new Map<string, S>();
  private timer?: NodeJS.Timeout;
  constructor(private db: Db, private vault: Vault) {}
  /** The address can be given only by a test. */
  start(onNews: (accountId: string) => Promise<unknown>, url = PAPER_STREAM, everyMs = 10_000) {
    const go = () => this.align(onNews, url).catch(() => undefined);
    this.timer = setInterval(go, everyMs); return go();
  }
  status() { return Object.fromEntries([...this.live].map(([k, v]) => [k, v.state])); }

  private async align(onNews: (id: string) => Promise<unknown>, url: string) {
    const want = await this.db.brokerConnection.findMany({ where: { env: 'PAPER', method: 'REST', status: 'OK', broker: { adapterKey: 'ALPACA' } }, include: { accounts: { where: { archivedAt: null } } } });
    for (const [id, s] of this.live) if (!want.some((c) => `${c.id}:${c.readSecretId}:${c.tradeSecretId}` === id)) { this.live.delete(id); clearTimeout(s.timer); s.ws.terminate(); }
    for (const c of want) {
      const id = `${c.id}:${c.readSecretId}:${c.tradeSecretId}`, cur = this.live.get(id);
      if (!c.accounts.length || (cur && (['CONNECTING', 'LIVE'].includes(cur.state) || Date.now() < cur.next))) continue;
      const k = await this.vault.use(c.readSecretId ?? c.tradeSecretId, 'broker-sync', 'PAPER');
      const ws = new WebSocket(url, { handshakeTimeout: 10_000, maxPayload: 1 << 20 }), s: S = { ws, state: 'CONNECTING', tries: (cur?.tries ?? 0) + 1, next: 0 };
      this.live.set(id, s);
      ws.on('open', () => ws.send(JSON.stringify({ action: 'auth', key: k.keyId, secret: k.secretKey })));
      ws.on('message', (raw) => {
        let m: any; try { m = JSON.parse(String(raw)); } catch { return; }
        if (m?.stream === 'authorization') {
          if (m.data?.status !== 'authorized') { s.state = 'REFUSED'; ws.close(); return; }
          s.state = 'LIVE'; s.tries = 0; ws.send(JSON.stringify({ action: 'listen', data: { streams: ['trade_updates'] } }));
        }
        // Several fills in a moment become one question to the broker.
        if (m?.stream === 'trade_updates' && s.state === 'LIVE') s.timer ??= setTimeout(() => { s.timer = undefined; for (const a of c.accounts) onNews(a.id).catch(() => undefined); }, 150);
      });
      ws.on('error', () => undefined); // 'close' always follows
      ws.on('close', () => { if (s.state !== 'REFUSED') s.state = 'DOWN'; s.next = Date.now() + (s.state === 'REFUSED' ? 600_000 : Math.min(300_000, 5_000 * 2 ** Math.min(s.tries, 6))); });
    }
  }
  onModuleDestroy() { clearInterval(this.timer); for (const s of this.live.values()) { clearTimeout(s.timer); s.ws.terminate(); } this.live.clear(); }
}
