import 'reflect-metadata';
import { createApp } from './app.js';
import { config } from './core/config.js';
import { LiveGateway } from './http/live.gateway.js';
import { SystemService } from './ops/system.service.js';
import { Seed } from './settings/seed.service.js';

async function main() {
  const app = await createApp();
  await app.get(Seed).run();
  app.enableShutdownHooks();
  await app.listen(config().PORT, config().HOST);
  app.get(LiveGateway).attach(app.getHttpServer());
  const sys = app.get(SystemService);
  const beat = () => sys.beat('api').catch(() => undefined);
  await beat();
  setInterval(beat, 15_000).unref();
  console.log(`api ready on ${config().HOST}:${config().PORT} (${config().DEPLOY_ENV})`);
}
main().catch((e) => { console.error(e); process.exit(1); });
