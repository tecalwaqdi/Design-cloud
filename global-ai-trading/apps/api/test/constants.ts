import { tmpdir } from 'node:os';
import { join } from 'node:path';
/** Every parallel worker has its own database, Redis index and folder. The main process uses the template. */
const pool = process.env.VITEST_POOL_ID;
export const TEST_ROOT = join(tmpdir(), 'gat-test');
export const TEST_DIR = pool ? join(TEST_ROOT, `p${pool}`) : TEST_ROOT;
const base = process.env.TEST_PG ?? 'postgresql://gat:gat@127.0.0.1:55432', redis = process.env.TEST_REDIS ?? 'redis://127.0.0.1:56379';
export const TEMPLATE = 'gat_test', ADMIN_URL = `${base}/postgres`;
export const TEST_DB = pool ? `gat_p${pool}_test` : TEMPLATE;
export const TEST_ENV: Record<string, string> = {
  DATABASE_URL: `${base}/${TEST_DB}`, REDIS_URL: `${redis}/${4 + Number(pool ?? 0)}`, DEPLOY_ENV: 'test',
  MASTER_KEY: Buffer.alloc(32, 7).toString('base64'), MASTER_KEY_FILE: '', INTERNAL_TOKEN: 'test-internal-token-1234', EMERGENCY_TOKEN: 'test-emergency-token-1234', SETUP_TOKEN: 'test-setup',
  HALT_FILE: join(TEST_DIR, 'HALT'), BACKUP_DIR: join(TEST_DIR, 'backups'), AUDIT_ANCHOR_FILE: join(TEST_DIR, 'anchor.log'), QUANT_URL: 'http://127.0.0.1:8077', BROWSER_URL: 'http://127.0.0.1:4177', APP_ORIGIN: 'http://localhost:3000',
};
