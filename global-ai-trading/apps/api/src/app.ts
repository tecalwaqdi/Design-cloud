import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { CoreModule } from './core.module.js';
import { config } from './core/config.js';
import { redactText } from './domain/redact.js';
import { AuthGuard } from './http/auth.guard.js';
import { AuthController, MeController, SecurityController, UsersController } from './http/identity.controllers.js';
import { LiveGateway } from './http/live.gateway.js';
import { AiController, MarketsController, StrategiesController } from './http/market.controllers.js';
import { BrowserController, NotificationsController, ReportsController, SettingsController, SystemController } from './http/ops.controllers.js';
import { BrokersController, OrdersController, RiskController } from './http/trading.controllers.js';

(BigInt.prototype as any).toJSON = function () { return this.toString(); };

@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(e: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse(), traceId = host.switchToHttp().getRequest().ctx?.traceId;
    if (res.headersSent) return res.end();
    if (e instanceof HttpException) { const b = e.getResponse() as any; return res.status(e.getStatus()).json({ code: b.code ?? (e.getStatus() === 404 ? 'NOT_FOUND' : 'BAD_REQUEST'), detail: b.detail ?? null, traceId }); }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') return res.status(404).json({ code: 'NOT_FOUND', detail: null, traceId });
      if (e.code === 'P2002') return res.status(409).json({ code: 'EXISTS', detail: null, traceId });
      if (e.code === 'P2003') return res.status(409).json({ code: 'IN_USE', detail: null, traceId });
    }
    const down = e instanceof Prisma.PrismaClientInitializationError || ['P1001', 'P1002', 'P1008', 'P1017'].includes(e?.code);
    if (e?.type === 'entity.too.large') return res.status(413).json({ code: 'TOO_LARGE', detail: null, traceId });
    if (e?.type === 'entity.parse.failed') return res.status(400).json({ code: 'BAD_REQUEST', detail: null, traceId });
    console.error(traceId, redactText(String(e?.stack ?? e)));
    // The reason stays in the server log. The caller gets the trace id to look it up.
    return res.status(down ? 503 : 500).json({ code: down ? 'DATABASE_DOWN' : 'INTERNAL', detail: null, traceId });
  }
}

@Module({
  imports: [CoreModule],
  controllers: [AuthController, MeController, UsersController, SecurityController, BrokersController, OrdersController, RiskController, MarketsController, StrategiesController, AiController, SettingsController, NotificationsController, SystemController, ReportsController, BrowserController],
  providers: [LiveGateway, { provide: APP_GUARD, useClass: AuthGuard }, { provide: APP_FILTER, useClass: ErrorFilter }],
})
export class AppModule {}

export function configure(app: NestExpressApplication) {
  app.set('trust proxy', config().TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
  app.use(cookieParser());
  app.use((_q: any, r: any, n: any) => { r.setHeader('cache-control', 'no-store'); n(); });
  app.useBodyParser('json', { limit: '256kb' });
  return app;
}
export async function createApp(quiet = false) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, logger: quiet ? false : ['error', 'warn'] });
  // Only the price file import may be large.
  app.useBodyParser('json', { limit: '8mb', type: (r: any) => r.url === '/api/bars/import' && String(r.headers['content-type']).startsWith('application/json') } as any);
  return configure(app);
}
export function openapi(app: NestExpressApplication) {
  return SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Global AI Trading API').setVersion('0.1.0').setDescription('Session cookie authentication. Every changing request needs the header x-gat-csrf: 1 and the panel origin. Sensitive requests answer STEP_UP_REQUIRED until POST /api/auth/step-up.').addCookieAuth('gat_session').build());
}
