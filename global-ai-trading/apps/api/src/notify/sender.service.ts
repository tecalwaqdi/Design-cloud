import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';
import webpush from 'web-push';
import type { Notification, NotificationChannel } from '@prisma/client';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { redactText } from '../domain/redact.js';
import { Notifier } from './notifier.service.js';

export interface Transports {
  telegram(token: string, body: { chat_id: string; text: string }): Promise<void>;
  email(smtp: any, mail: { from: string; to: string; subject: string; text: string; attachments?: { filename: string; content: Buffer }[] }): Promise<void>;
  push(sub: any, payload: string): Promise<void>;
}
const real: Transports = {
  async telegram(token, body) {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`Telegram HTTP ${r.status}: ${(await r.text()).slice(0, 120)}`);
  },
  async email(smtp, mail) { await nodemailer.createTransport({ ...smtp, connectionTimeout: 15_000, requireTLS: !smtp.secure }).sendMail(mail); },
  async push(sub, payload) {
    const c = config();
    if (!c.VAPID_PUBLIC || !c.VAPID_PRIVATE) throw new Error('VAPID keys are not configured');
    webpush.setVapidDetails(c.VAPID_SUBJECT, c.VAPID_PUBLIC, c.VAPID_PRIVATE);
    await webpush.sendNotification(sub, payload, { timeout: 15_000 });
  },
};
const BACKOFF = [0, 30, 120, 600, 1800];

@Injectable()
export class Sender {
  transports: Transports = real;
  constructor(private db: Db, private vault: Vault, private audit: Audit, private notify: Notifier) {}

  async deliver(c: NotificationChannel, n: Pick<Notification, 'title' | 'body' | 'titleEn' | 'bodyEn' | 'link'>, attachments?: { filename: string; content: Buffer }[]) {
    const cfg = c.config as any, en = cfg.locale === 'en';
    const title = en ? n.titleEn || n.title : n.title, body = en ? n.bodyEn || n.body : n.body;
    // The link opens the panel, where the owner still has to sign in. It carries no token.
    const url = n.link ? config().APP_ORIGIN + n.link : '';
    if (c.kind === 'TELEGRAM') return this.transports.telegram((await this.vault.use(c.secretId, 'notifier')).token, { chat_id: String(cfg.chatId), text: [title, body, url].filter(Boolean).join('\n') });
    if (c.kind === 'EMAIL') {
      const s = c.secretId ? await this.vault.use(c.secretId, 'notifier') : null;
      return this.transports.email({ host: cfg.host, port: Number(cfg.port), secure: !!cfg.secure, auth: s ? { user: s.user, pass: s.password } : undefined }, { from: cfg.from, to: (cfg.to as string[]).join(', '), subject: title, text: [body, url].filter(Boolean).join('\n\n'), attachments });
    }
    const subs = await this.db.pushSubscription.findMany(cfg.userIds?.length ? { where: { userId: { in: cfg.userIds } } } : undefined);
    if (!subs.length) throw new Error('no browser is subscribed');
    let ok = 0, last = '';
    for (const s of subs) {
      try { await this.transports.push({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ title, body, link: n.link })); ok++; }
      catch (e: any) { last = e?.message; if ([404, 410].includes(e?.statusCode)) await this.db.pushSubscription.delete({ where: { endpoint: s.endpoint } }).catch(() => undefined); }
    }
    if (!ok) throw new Error(last || 'push failed');
  }

  /** Repeating a message is harmless, so it is retried. An order is never treated this way. */
  async run() {
    const due = await this.db.notificationDelivery.findMany({ where: { status: 'PENDING', attempts: { lt: BACKOFF.length } }, include: { notification: true }, orderBy: { id: 'asc' }, take: 50 });
    let sent = 0;
    for (const d of due) {
      if (d.attempts && Date.now() - d.updatedAt.getTime() < BACKOFF[d.attempts] * 1000) continue;
      const c = await this.db.notificationChannel.findUnique({ where: { id: d.channelId } });
      if (!c?.enabled) { await this.db.notificationDelivery.update({ where: { id: d.id }, data: { status: 'FAILED', error: 'CHANNEL_DISABLED' } }); continue; }
      try { await this.deliver(c, d.notification); await this.db.notificationDelivery.update({ where: { id: d.id }, data: { status: 'SENT', attempts: { increment: 1 }, error: null } }); sent++; }
      catch (e: any) { await this.db.notificationDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, status: d.attempts + 1 >= BACKOFF.length ? 'FAILED' : 'PENDING', error: redactText(String(e?.code ?? e?.message)).slice(0, 300) } }); }
    }
    return sent;
  }
  async test(id: string, actor: string, traceId: string) {
    const c = await this.db.notificationChannel.findUnique({ where: { id } });
    if (!c) throw notFound('channel');
    let result = 'OK';
    try { await this.deliver(c, { title: 'رسالة اختبار', body: 'قناة الإشعارات تعمل.', titleEn: 'Test message', bodyEn: 'This notification channel works.', link: '/notifications' }); }
    catch (e: any) { result = redactText(String(e?.code && e.code !== 'EAUTH' ? e.code : e?.message)).slice(0, 300); }
    await this.db.notificationChannel.update({ where: { id }, data: { lastTestAt: new Date(), lastTestResult: result } });
    await this.audit.log({ traceId, actor, action: 'channel.test', target: id, data: { ok: result === 'OK' } });
    return { ok: result === 'OK', detail: result };
  }
}
