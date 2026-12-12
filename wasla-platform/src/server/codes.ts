import "server-only";
import { randomBytes, randomInt } from "crypto";
import { db, type Tx } from "./db";

const START: Record<string, number> = { request: 24000, offer: 1000, supplier: 100, payment: 8000 };

export async function nextCode(key: "request" | "offer" | "supplier" | "payment", tx: Tx = db) {
  const row = await tx.counter.upsert({
    where: { key },
    create: { key, value: START[key] + 1 },
    update: { value: { increment: 1 } },
  });
  const prefix = { request: "R", offer: "Q", supplier: "S", payment: "P" }[key];
  return `${prefix}-${row.value}`;
}

export function secureToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

export function otpCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}
