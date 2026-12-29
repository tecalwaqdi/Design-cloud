import { readFileSync, existsSync } from 'node:fs';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://127.0.0.1:56379'),
  MASTER_KEY: z.string().optional(),
  MASTER_KEY_FILE: z.string().optional(),
  APP_ORIGIN: z.string().default('http://localhost:3000'),
  /** Development only. A tunnel such as GitHub Codespaces replaces the Origin header with this one. */
  FORWARDED_ORIGIN: z.string().optional(),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('127.0.0.1'),
  QUANT_URL: z.string().default('http://127.0.0.1:8000'),
  BROWSER_URL: z.string().default('http://127.0.0.1:4100'),
  WATCHDOG_PORT: z.coerce.number().default(4200),
  INTERNAL_TOKEN: z.string().min(16),
  EMERGENCY_TOKEN: z.string().min(16),
  SETUP_TOKEN: z.string().optional(),
  HALT_FILE: z.string().default('var/HALT'),
  BACKUP_DIR: z.string().default('var/backups'),
  AUDIT_ANCHOR_FILE: z.string().default('var/audit-anchor.log'),
  DEPLOY_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  TRUST_PROXY: z.coerce.number().default(0),
  VAPID_PUBLIC: z.string().optional(),
  VAPID_PRIVATE: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:owner@example.invalid'),
});
export type Config = Omit<z.infer<typeof schema>, 'MASTER_KEY'> & { masterKey: Buffer; secureCookies: boolean };

let cached: Config | undefined;
export function config(): Config {
  if (cached) return cached;
  const e = schema.parse(process.env);
  const raw = e.MASTER_KEY_FILE && existsSync(e.MASTER_KEY_FILE) ? readFileSync(e.MASTER_KEY_FILE, 'utf8').trim() : e.MASTER_KEY;
  if (!raw) throw new Error('MASTER_KEY_FILE or MASTER_KEY is required (32 bytes, base64). The key is never stored in the database.');
  const masterKey = Buffer.from(raw, 'base64');
  if (masterKey.length !== 32) throw new Error('The master key must be 32 bytes encoded in base64');
  const { MASTER_KEY: _drop, ...rest } = e;
  if (rest.DEPLOY_ENV === 'production' && !rest.APP_ORIGIN.startsWith('https://')) throw new Error('APP_ORIGIN must use https in production');
  if (rest.FORWARDED_ORIGIN && rest.DEPLOY_ENV !== 'development' && rest.DEPLOY_ENV !== 'test') throw new Error('FORWARDED_ORIGIN is for a trial machine only');
  return (cached = { ...rest, masterKey, secureCookies: rest.APP_ORIGIN.startsWith('https://') });
}
export const isOurOrigin = (o: string | undefined) => !!o && (o === config().APP_ORIGIN || (!!config().FORWARDED_ORIGIN && config().FORWARDED_ORIGIN!.split(',').includes(o)));
export const CONFIG = 'CONFIG';
