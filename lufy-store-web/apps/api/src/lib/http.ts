import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ZodType, ZodTypeDef } from "zod";

export class ApiError extends HTTPException {
  constructor(status: 400 | 401 | 403 | 404 | 409 | 410 | 415 | 422 | 423 | 429 | 500 | 502 | 503, public code: string, message: string) {
    super(status, { message });
  }
}

export async function parseJson<T>(c: Context, schema: ZodType<T, ZodTypeDef, unknown>): Promise<T> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new ApiError(400, "invalid_json", "صيغة الطلب غير صحيحة");
  }
  const r = schema.safeParse(body);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new ApiError(422, "validation_error", `${first?.path.join(".") || "body"}: ${first?.message}`);
  }
  return r.data;
}

export const clientIp = (c: Context) => c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0] ?? "unknown";

export const isUniqueError = (e: unknown) => /UNIQUE/.test(String((e as Error)?.message) + String((e as { cause?: Error })?.cause?.message));
