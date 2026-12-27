import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_DIR, TEST_ENV } from './constants.js';

/** A separate database and Redis index, a real migration run and the real analysis service. No outside network. */
export default async function () {
  rmSync(TEST_DIR, { recursive: true, force: true });
  mkdirSync(TEST_DIR, { recursive: true });
  const env = { ...process.env, ...TEST_ENV };
  if (!new URL(TEST_ENV.DATABASE_URL).pathname.endsWith('_test')) throw new Error('tests only run on a database whose name ends with _test');
  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient({ datasourceUrl: TEST_ENV.DATABASE_URL });
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS public CASCADE');
  await db.$executeRawUnsafe('CREATE SCHEMA public');
  await db.$disconnect();
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { env, stdio: 'pipe' });
  const { Redis } = await import('ioredis');
  const r = new Redis(TEST_ENV.REDIS_URL);
  await r.flushdb();
  r.disconnect();
  const dir = resolve(__dirname, '../../../services/quant');
  const bin = [process.env.QUANT_PYTHON, `${dir}/.venv/bin/python`].find((p) => p && existsSync(p)) ?? 'python3';
  const p = spawn(bin, ['-m', 'uvicorn', 'gat_quant.app:app', '--port', '8077', '--log-level', 'warning'], { cwd: dir, env, stdio: 'inherit' });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${TEST_ENV.QUANT_URL}/health`).then((x) => x.ok, () => false)) return () => { p.kill(); };
    await new Promise((ok) => setTimeout(ok, 200));
  }
  p.kill();
  throw new Error('analysis service did not start');
}
