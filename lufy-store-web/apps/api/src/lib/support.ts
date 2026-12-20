import { asc, eq } from "drizzle-orm";
import type { Env } from "../env";
import { getDb, schema } from "./db";
import { getWaConfig, sendText, windowOpen } from "./whatsapp";

export const TICKET_CATEGORY_AR = { order: "مشكلة في طلب", activation: "التفعيل والاستخدام", payment: "الدفع", refund: "استرجاع أو استبدال", other: "استفسار آخر" } as const;
export const TICKET_STATUS_AR = { open: "بانتظار الرد", answered: "تم الرد", closed: "مغلقة" } as const;

export async function nextTicketNumber(d1: D1Database): Promise<number> {
  const row = await d1.prepare("INSERT INTO counters (name, value) VALUES ('ticket', 1001) ON CONFLICT(name) DO UPDATE SET value = value + 1 RETURNING value").first<{ value: number }>();
  return row!.value;
}

export async function ticketMessages(env: Env, ticketId: string, includeInternal: boolean) {
  const rows = await getDb(env.DB).select().from(schema.ticketMessages).where(eq(schema.ticketMessages.ticketId, ticketId)).orderBy(asc(schema.ticketMessages.createdAt));
  return rows.filter((m) => includeInternal || !m.internal).map((m) => ({ id: m.id, authorType: m.authorType, authorName: m.authorName, body: m.body, internal: m.internal, createdAt: m.createdAt }));
}

/** Tells the customer about a staff reply on WhatsApp — only inside the free 24h service window (no paid template). */
export async function notifyTicketReply(env: Env, ticketId: string) {
  const cfg = await getWaConfig(env);
  if (!cfg) return;
  const db = getDb(env.DB);
  const t = await db.select().from(schema.tickets).where(eq(schema.tickets.id, ticketId)).get();
  if (!t) return;
  const cu = await db.select().from(schema.customers).where(eq(schema.customers.id, t.customerId)).get();
  if (!cu || !(await windowOpen(env, cu.phone))) return;
  const link = `${cfg.settings.storeUrl.replace(/\/+$/, "")}/account/support/${t.number}`;
  await sendText(cfg, cu.phone, `💬 رد جديد على تذكرتك #${t.number}: ${t.subject}\n${link}`);
}
