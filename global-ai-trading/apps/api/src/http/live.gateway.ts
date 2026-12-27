import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { IncomingMessage, Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { config } from '../core/config.js';
import { RedisBus } from '../core/redis.service.js';
import { accountScope } from '../domain/permissions.js';
import { Auth } from '../identity/auth.service.js';
import { Authz } from '../identity/authz.service.js';
import { COOKIE } from './auth.guard.js';

interface Client { ws: WebSocket; token: string; scope: '*' | string[]; alive: boolean }

/** Pushes "something changed" to open panels. Each one gets only events of accounts it may see, and it can send nothing. */
@Injectable()
export class LiveGateway implements OnModuleDestroy {
  private clients = new Set<Client>();
  private timer?: NodeJS.Timeout;
  private wss?: WebSocketServer;
  constructor(private bus: RedisBus, private auth: Auth, private authz: Authz) {}

  private async identify(token: string) {
    const s = await this.auth.resolve(token);
    const p = s && (await this.authz.principal(s.user.id));
    return p?.status === 'ACTIVE' ? accountScope(p, 'accounts:view') : null;
  }
  attach(server: Server) {
    const wss = (this.wss = new WebSocketServer({ noServer: true, maxPayload: 1024 }));
    server.on('upgrade', async (req: IncomingMessage, socket, head) => {
      const deny = (c: string) => { socket.write(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`); socket.destroy(); };
      socket.on('error', () => undefined);
      try {
        if (new URL(req.url ?? '/', 'http://x').pathname !== '/ws') return deny('404 Not Found');
        if (req.headers.origin !== config().APP_ORIGIN) return deny('403 Forbidden');
        const token = decodeURIComponent((req.headers.cookie ?? '').split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '');
        const scope = await this.identify(token);
        if (!scope) return deny('401 Unauthorized');
        wss.handleUpgrade(req, socket, head, (ws) => {
          const c: Client = { ws, token, scope, alive: true };
          this.clients.add(c);
          ws.on('pong', () => (c.alive = true)); ws.on('close', () => this.clients.delete(c)); ws.on('error', () => ws.terminate());
          ws.send('{"type":"ready"}');
        });
      } catch { deny('500 Error'); }
    });
    this.bus.subscribe((e) => {
      const msg = JSON.stringify(e);
      for (const c of this.clients) if (c.ws.readyState === WebSocket.OPEN && (!e.accountId || c.scope === '*' || c.scope.includes(e.accountId))) c.ws.send(msg);
    });
    // Rights are read again every 20 seconds, so a withdrawn session or role also loses the live view.
    this.timer = setInterval(async () => {
      for (const c of [...this.clients]) {
        const scope = await this.identify(c.token).catch(() => null);
        if (!scope || !c.alive) { c.ws.close(4401); this.clients.delete(c); continue; }
        c.scope = scope; c.alive = false; c.ws.ping();
      }
    }, 20_000);
  }
  onModuleDestroy() { clearInterval(this.timer); for (const c of this.clients) c.ws.terminate(); this.wss?.close(); }
}
