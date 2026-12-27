import { applyDecorators, createParamDecorator, ExecutionContext, PipeTransform, SetMetadata } from '@nestjs/common';
import { ApiBody, ApiQuery } from '@nestjs/swagger';
import { z } from 'zod';
import { AppError } from '../core/errors.js';
import type { Permission, Principal } from '../domain/permissions.js';

export interface Ctx { principal: Principal; sessionId: string; traceId: string; ip: string; userAgent: string; stepUpAt: Date | null; locale: string }
export const PERM = 'perm', PUBLIC = 'public', AUTHED = 'authed', STEPUP = 'stepup', INTERNAL = 'internal';
export const Perm = (p: Permission) => SetMetadata(PERM, p);
export const Public = () => SetMetadata(PUBLIC, true);
/** Any signed-in user, for their own data only. */
export const Authed = () => SetMetadata(AUTHED, true);
export const StepUp = () => SetMetadata(STEPUP, true);
export const C = createParamDecorator((_d, x: ExecutionContext): Ctx => x.switchToHttp().getRequest().ctx);

export class Z implements PipeTransform {
  constructor(private schema: z.ZodType) {}
  transform(v: unknown) {
    const r = this.schema.safeParse(v ?? {});
    if (!r.success) throw new AppError('VALIDATION', 422, r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
    return r.data;
  }
}
/** Documents a zod body in OpenAPI. */
export const Doc = (s: z.ZodType) => applyDecorators(ApiBody({ schema: z.toJSONSchema(s, { unrepresentable: 'any', io: 'input', target: 'openapi-3.0' }) as any }));
export const DocQ = (...names: string[]) => applyDecorators(...names.map((name) => ApiQuery({ name, required: false })));
/** Decimal amount as a string: never a float. */
export const zDec = z.union([z.string(), z.number()]).transform((v) => String(v)).pipe(z.string().regex(/^\d{1,15}(\.\d{1,8})?$/, 'Expected a non-negative decimal'));
