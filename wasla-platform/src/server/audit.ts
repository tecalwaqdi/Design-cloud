import "server-only";
import type { Prisma } from "@prisma/client";
import { db, type Tx } from "./db";

type Actor = { type: "admin" | "supplier" | "customer" | "system"; id?: string | null; name?: string | null };

export async function audit(actor: Actor, action: string, entity: string, entityId?: string | null, details?: Prisma.InputJsonValue, tx: Tx = db) {
  await tx.auditLog.create({
    data: { actorType: actor.type, actorId: actor.id ?? null, actorName: actor.name ?? null, action, entity, entityId: entityId ?? null, details },
  });
}

export async function requestEvent(requestId: string, type: string, message: string, actor?: string, tx: Tx = db) {
  await tx.requestEvent.create({ data: { requestId, type, message, actor } });
}
