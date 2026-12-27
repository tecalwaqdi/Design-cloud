import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { SettingKey, SETTINGS } from './registry.js';

@Injectable()
export class Settings {
  private cache = new Map<string, { v: any; until: number }>();
  constructor(private db: Db, private audit: Audit) {}

  async get<T = any>(key: SettingKey): Promise<T> {
    const c = this.cache.get(key);
    if (c && c.until > Date.now()) return c.v;
    const row = await this.db.setting.findUnique({ where: { key } });
    // A stored value that no longer matches the schema is ignored in favour of the safe default.
    const parsed = SETTINGS[key].schema.safeParse(row?.value);
    const v = parsed.success ? parsed.data : SETTINGS[key].def;
    this.cache.set(key, { v, until: Date.now() + 3000 });
    return v as T;
  }
  async all() {
    const rows = new Map((await this.db.setting.findMany()).map((r) => [r.key, r]));
    return Promise.all(Object.entries(SETTINGS).map(async ([key, d]) => ({ key, label: d.label, labelAr: d.labelAr, perm: d.perm, restart: d.restart ?? [], value: await this.get(key as SettingKey), def: d.def, version: rows.get(key)?.version ?? 0, updatedAt: rows.get(key)?.updatedAt ?? null, updatedBy: rows.get(key)?.updatedBy ?? null })));
  }
  def(key: string) {
    const d = SETTINGS[key as SettingKey];
    if (!d) throw notFound('setting');
    return d;
  }
  /** Shows what would change, without changing it. */
  async preview(key: string, value: unknown) {
    const d = this.def(key);
    const p = d.schema.safeParse(value);
    const before = await this.get(key as SettingKey);
    if (!p.success) return { valid: false, issues: p.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })), changes: [], restart: [] };
    const after = p.data as any;
    const changes = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k])).map((k) => ({ field: k, from: before[k], to: after[k] }));
    return { valid: true, issues: [], changes, restart: changes.length ? (d.restart ?? []) : [] };
  }
  async set(key: string, value: unknown, actor: string, traceId: string, expectedVersion?: number) {
    const d = this.def(key);
    const p = d.schema.safeParse(value);
    if (!p.success) throw new AppError('INVALID_SETTING', 422, p.error.issues);
    const before = await this.get(key as SettingKey);
    const row = await this.db.$transaction(async (tx) => {
      const cur = await tx.setting.findUnique({ where: { key } });
      if (expectedVersion !== undefined && (cur?.version ?? 0) !== expectedVersion) throw new AppError('VERSION_CONFLICT', 409);
      if (!cur) await tx.settingVersion.upsert({ where: { key_version: { key, version: 0 } }, update: {}, create: { key, version: 0, value: d.def as any, by: 'default' } });
      const r = await tx.setting.upsert({ where: { key }, create: { key, value: p.data as any, version: 1, updatedBy: actor }, update: { value: p.data as any, version: { increment: 1 }, updatedBy: actor } });
      await tx.settingVersion.create({ data: { key, version: r.version, value: p.data as any, by: actor } });
      await this.audit.log({ traceId, actor, action: 'setting.update', target: key, data: { before, after: p.data, version: r.version } }, tx);
      return r;
    });
    this.cache.delete(key);
    return row;
  }
  history(key: string) { return this.db.settingVersion.findMany({ where: { key }, orderBy: { version: 'desc' }, take: 50 }); }
  /** Settings contain no trading authority, so restoring an old one can never re-enable live trading or a mandate. */
  async rollback(key: string, version: number, actor: string, traceId: string) {
    const v = await this.db.settingVersion.findUnique({ where: { key_version: { key, version } } });
    if (!v) throw notFound('version');
    return this.set(key, v.value, actor, traceId);
  }
}
