import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";

export async function schedule(type: string, runAt: Date, payload: Prisma.InputJsonValue, dedupeKey?: string) {
  if (dedupeKey) {
    await db.job.upsert({
      where: { dedupeKey },
      create: { type, runAt, payload, dedupeKey },
      update: { runAt, payload, status: "PENDING", attempts: 0, lastError: null },
    });
    return;
  }
  await db.job.create({ data: { type, runAt, payload } });
}

export async function cancelJobs(dedupePrefix: string) {
  await db.job.updateMany({
    where: { status: "PENDING", dedupeKey: { startsWith: dedupePrefix } },
    data: { status: "CANCELLED" },
  });
}
