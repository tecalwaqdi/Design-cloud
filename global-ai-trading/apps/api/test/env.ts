import { beforeAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { Redis } from 'ioredis';
import { mkdirSync, rmSync } from 'node:fs';
import { ADMIN_URL, TEMPLATE, TEST_DB, TEST_DIR, TEST_ENV } from './constants.js';
Object.assign(process.env, TEST_ENV);
// Each test file starts from a fresh copy of the migrated template.
if (!/^gat_p\d+_test$/.test(TEST_DB)) throw new Error('unexpected test database');
rmSync(TEST_DIR, { recursive: true, force: true });
mkdirSync(TEST_DIR, { recursive: true });
beforeAll(async () => {
  const db = new PrismaClient({ datasourceUrl: ADMIN_URL });
  await db.$executeRawUnsafe(`DROP DATABASE IF EXISTS "${TEST_DB}" WITH (FORCE)`);
  for (let n = 0; ; n++) {
    // The template can be busy for a moment while another worker copies it.
    try { await db.$executeRawUnsafe(`CREATE DATABASE "${TEST_DB}" TEMPLATE "${TEMPLATE}"`); break; } catch (e) { if (n > 40) throw e; await new Promise((r) => setTimeout(r, 150)); }
  }
  await db.$disconnect();
  const r = new Redis(TEST_ENV.REDIS_URL);
  await r.flushdb();
  r.disconnect();
});
