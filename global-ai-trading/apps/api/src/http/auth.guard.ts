import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import { config } from '../core/config.js';
import { AppError } from '../core/errors.js';
import { RedisBus } from '../core/redis.service.js';
import { Auth } from '../identity/auth.service.js';
import { Authz } from '../identity/authz.service.js';
import { Settings } from '../settings/settings.service.js';
import { AUTHED, PERM, PUBLIC, STEPUP } from './decorators.js';

export const COOKIE = 'gat_session', DEVICE_COOKIE = 'gat_device';
const toInt = (ip: string) => ip.split('.').reduce((a, o) => a * 256 + +o, 0);
export function inCidr(ip: string, cidr: string) {
  const [net, bits = '32'] = cidr.split('/');
  const size = 2 ** (32 - +bits);
  return /^(\d+\.){3}\d+$/.test(ip) && Math.floor(toInt(ip) / size) === Math.floor(toInt(net) / size);
}
/** Default deny: a route without an explicit access rule is refused. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private ref: Reflector, private auth: Auth, private authz: Authz, private settings: Settings, private bus: RedisBus) {}

  async canActivate(x: ExecutionContext) {
    const req = x.switchToHttp().getRequest(), res = x.switchToHttp().getResponse();
    const meta = <T>(k: string) => this.ref.getAllAndOverride<T>(k, [x.getHandler(), x.getClass()]);
    const ip = String(req.ip ?? '').replace(/^::ffff:/, '').replace('::1', '127.0.0.1');
    const traceId = randomUUID();
    res.setHeader('x-trace-id', traceId);
    const ctx: any = (req.ctx = { ip, traceId, userAgent: String(req.headers['user-agent'] ?? '') });

    const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (mutating) {
      const origin = req.headers.origin;
      if ((origin && origin !== config().APP_ORIGIN) || req.headers['x-gat-csrf'] !== '1') throw new AppError('CSRF', 403);
    }
    const isHalt = req.path === '/api/halts' && req.method === 'POST';
    const net = await this.settings.get('security.network');
    if (net.blockIps.includes(ip)) throw new AppError('IP_BLOCKED', 403);
    if (net.allowCidrs.length && !net.allowCidrs.some((c: string) => inCidr(ip, c))) throw new AppError('IP_BLOCKED', 403);
    // The stop button is never rate limited.
    if (!isHalt && (await this.bus.hit(`rl:${ip}`, 60)) > (await this.settings.get('security.rateLimit')).perMinute) throw new AppError('RATE_LIMITED', 429);

    if (meta(PUBLIC)) return true;
    const s = await this.auth.resolve(req.cookies?.[COOKIE]);
    if (!s) throw new AppError('UNAUTHENTICATED', 401);
    const p = await this.authz.principal(s.user.id);
    if (!p || p.status !== 'ACTIVE') throw new AppError('ACCOUNT_LOCKED', 423);
    Object.assign(ctx, { principal: p, sessionId: s.session.id, stepUpAt: s.session.stepUpAt, locale: s.user.locale });

    const perm = meta<any>(PERM);
    if (!perm && !meta(AUTHED)) throw new AppError('FORBIDDEN', 403, { reason: 'NO_ACCESS_RULE' });
    if (perm) {
      // Without a scope this asks: does any live grant carry the right? Handlers then check the exact account, market and strategy.
      this.authz.require(p, perm);
    }
    const pol = await this.settings.get('security.login');
    if (pol.requireTotpForAll && !s.user.totpEnabled && !req.path.startsWith('/api/me') && !req.path.startsWith('/api/auth') && !isHalt) throw new AppError('TOTP_SETUP_REQUIRED', 403);
    if (meta(STEPUP)) {
      const max = (await this.settings.get('security.session')).stepUpMinutes * 60_000;
      if (!s.session.stepUpAt || Date.now() - s.session.stepUpAt.getTime() > max) throw new AppError('STEP_UP_REQUIRED', 401);
    }
    const m = await this.settings.get('system.maintenance');
    if (m.enabled && mutating && !p.isOwner && !isHalt) throw new AppError('MAINTENANCE', 503, m.message);
    return true;
  }
}
