import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = join(tmpdir(), 'gat-test');
const base = process.env.TEST_PG ?? 'postgresql://gat:gat@127.0.0.1:55432';
export const TEST_DIR = dir;
export const TEST_ENV: Record<string, string> = {
  DATABASE_URL: `${base}/gat_test`, REDIS_URL: process.env.TEST_REDIS ?? 'redis://127.0.0.1:56379/5', DEPLOY_ENV: 'test',
  MASTER_KEY: Buffer.alloc(32, 7).toString('base64'), MASTER_KEY_FILE: '', INTERNAL_TOKEN: 'test-internal-token-1234', EMERGENCY_TOKEN: 'test-emergency-token-1234', SETUP_TOKEN: 'test-setup',
  HALT_FILE: join(dir, 'HALT'), BACKUP_DIR: join(dir, 'backups'), AUDIT_ANCHOR_FILE: join(dir, 'anchor.log'), QUANT_URL: 'http://127.0.0.1:8077', BROWSER_URL: 'http://127.0.0.1:4177', APP_ORIGIN: 'http://localhost:3000',
};
