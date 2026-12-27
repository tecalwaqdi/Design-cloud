import { z } from 'zod';
/** Every operational setting, with its validation, default and effect (section 23). */
export interface SettingDef { schema: z.ZodType; def: unknown; label: string; labelAr: string; restart?: string[]; perm: 'settings:manage' | 'security:manage' }
const S = (schema: z.ZodType, def: unknown, labelAr: string, label: string, perm: SettingDef['perm'] = 'settings:manage', restart?: string[]): SettingDef => ({ schema, def, label, labelAr, perm, restart });
const int = (a: number, b: number) => z.number().int().min(a).max(b);
export const SETTINGS = {
  'general.profile': S(z.object({ country: z.string().length(2), accountType: z.enum(['INDIVIDUAL']), reportingCurrency: z.string().length(3), timezone: z.string().refine((t) => { try { new Intl.DateTimeFormat('en', { timeZone: t }); return true; } catch { return false; } }) }),
    { country: 'SA', accountType: 'INDIVIDUAL', reportingCurrency: 'SAR', timezone: 'Asia/Riyadh' }, 'بلد الإقامة وعملة التقارير والمنطقة الزمنية', 'Residence, reporting currency and time zone'),
  'security.password': S(z.object({ minLength: int(12, 128), requireMixed: z.boolean() }), { minLength: 12, requireMixed: true }, 'سياسة كلمات المرور', 'Password policy', 'security:manage'),
  'security.session': S(z.object({ idleMinutes: int(5, 1440), maxHours: int(1, 720), stepUpMinutes: int(1, 30) }), { idleMinutes: 60, maxHours: 24, stepUpMinutes: 5 }, 'الجلسات والخمول', 'Sessions and idle time', 'security:manage'),
  'security.login': S(z.object({ maxFailures: int(3, 20), lockMinutes: int(1, 1440), requireTotpForAll: z.boolean() }), { maxFailures: 5, lockMinutes: 15, requireTotpForAll: false }, 'محاولات الدخول', 'Login attempts', 'security:manage'),
  'security.network': S(z.object({ allowCidrs: z.array(z.string().regex(/^(\d{1,3}\.){3}\d{1,3}(\/([0-9]|[12][0-9]|3[0-2]))?$/)).max(50), blockIps: z.array(z.string()).max(500) }), { allowCidrs: [], blockIps: [] }, 'عناوين IP المسموحة والمحظورة', 'Allowed and blocked IP addresses', 'security:manage'),
  'security.rateLimit': S(z.object({ perMinute: int(30, 5000), loginPerMinute: int(3, 60) }), { perMinute: 600, loginPerMinute: 10 }, 'حدود الطلبات', 'Request limits', 'security:manage'),
  'security.alerts': S(z.object({ newDevice: z.boolean(), failedLogins: z.boolean(), secretUse: z.boolean() }), { newDevice: true, failedLogins: true, secretUse: false }, 'التنبيهات الأمنية', 'Security alerts', 'security:manage'),
  'market.freshness': S(z.object({ autoMaxAgeSec: int(5, 300), manualMaxAgeSec: int(5, 900), maxDivergencePct: z.number().min(0.1).max(20) }), { autoMaxAgeSec: 45, manualMaxAgeSec: 120, maxDivergencePct: 2 }, 'حداثة الأسعار وتعارض المصادر', 'Price freshness and source divergence'),
  'execution.policy': S(z.object({ unknownCheckSec: int(5, 300), queuedTtlSec: int(30, 3600), approvalTtlSec: int(60, 86400) }), { unknownCheckSec: 10, queuedTtlSec: 300, approvalTtlSec: 1800 }, 'مهل الأوامر والموافقات', 'Order and approval deadlines'),
  'retention.policy': S(z.object({ loginDays: int(30, 3650), jobRunDays: int(7, 365), metricDays: int(1, 90), notificationDays: int(7, 3650), backupsKept: int(3, 365) }), { loginDays: 365, jobRunDays: 30, metricDays: 7, notificationDays: 180, backupsKept: 14 }, 'سياسة الاحتفاظ بالبيانات', 'Data retention'),
  'system.maintenance': S(z.object({ enabled: z.boolean(), message: z.string().max(300) }), { enabled: false, message: '' }, 'وضع الصيانة', 'Maintenance mode'),
  'system.alerts': S(z.object({ cpuPct: int(50, 100), memPct: int(50, 100), diskPct: int(50, 100) }), { cpuPct: 90, memPct: 90, diskPct: 85 }, 'حدود تنبيه السيرفر', 'Server alert thresholds'),
  'news.feeds': S(z.object({ feeds: z.array(z.object({ name: z.string().min(1).max(60), url: z.string().url().max(500) })).max(20) }), { feeds: [] }, 'مصادر الأخبار RSS', 'RSS news sources'),
  'worker.concurrency': S(z.object({ orders: int(1, 20) }), { orders: 4 }, 'توازي معالجة الأوامر', 'Order worker concurrency', 'settings:manage', ['worker']),
} satisfies Record<string, SettingDef>;
export type SettingKey = keyof typeof SETTINGS;
