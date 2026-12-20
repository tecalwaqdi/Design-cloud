import type { Context } from "hono";
import type { AppEnv } from "../env";
import { getDb, schema } from "./db";
import { clientIp } from "./http";

export async function audit(
  c: Context<AppEnv>,
  action: string,
  entityType: string,
  entityId: string | null,
  before?: unknown,
  after?: unknown,
) {
  const staff = c.get("staff");
  await getDb(c.env.DB).insert(schema.auditLog).values({
    actorType: staff ? "staff" : "system",
    actorId: staff?.id ?? null,
    actorName: staff?.name ?? null,
    action,
    entityType,
    entityId,
    before: before ?? null,
    after: after ?? null,
    ip: clientIp(c),
  });
}

/** Strip secrets before writing to the audit log. */
export function redact<T extends Record<string, unknown>>(obj: T | undefined | null, keys = ["passwordHash", "totpSecret"]) {
  if (!obj) return obj;
  const out: Record<string, unknown> = { ...obj };
  for (const k of keys) if (k in out) out[k] = "[redacted]";
  return out;
}
