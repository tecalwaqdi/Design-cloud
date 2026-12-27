import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { TEST_ENV, TEST_ROOT } from './constants.js';

/** A separate database and Redis index, a real migration run and the real analysis service. No outside network. */
export default async function () {
  rmSync(TEST_ROOT, { recursive: true, force: true });
  mkdirSync(TEST_ROOT, { recursive: true });
  const env = { ...process.env, ...TEST_ENV };
  if (!new URL(TEST_ENV.DATABASE_URL).pathname.endsWith('_test')) throw new Error('tests only run on a database whose name ends with _test');
  const { PrismaClient } = await import('@prisma/client');
  // A fresh machine has no test database yet.
  const url = new URL(TEST_ENV.DATABASE_URL), name = url.pathname.slice(1); url.pathname = '/postgres';
  const root = new PrismaClient({ datasourceUrl: url.toString() });
  if (!(await root.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${name}`).length) await root.$executeRawUnsafe(`CREATE DATABASE "${name.replace(/"/g, '')}"`);
  await root.$disconnect();
  const db = new PrismaClient({ datasourceUrl: TEST_ENV.DATABASE_URL });
  await db.$executeRawUnsafe('DROP SCHEMA IF EXISTS public CASCADE');
  await db.$executeRawUnsafe('CREATE SCHEMA public');
  await db.$disconnect();
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { env, stdio: 'pipe' });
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
