import { and, desc, eq, like, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { maskPhone } from "@lufy/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";
import { notifyTicketReply, TICKET_CATEGORY_AR, TICKET_STATUS_AR, ticketMessages } from "../../lib/support";

export const adminSupport = new Hono<AppEnv>()
  .get("/support", requireStaff("support.edit"), async (c) => {
    const q = c.req.query();
    const where: SQL[] = [];
    if (q.status === "active") where.push(or(eq(schema.tickets.status, "open"), eq(schema.tickets.status, "answered"))!);
    else if (q.status) where.push(eq(schema.tickets.status, q.status as "open"));
    if (q.q) where.push(or(like(schema.tickets.subject, `%${q.q}%`), eq(schema.tickets.number, Number(q.q) || -1), like(schema.customers.phone, `%${q.q.replace(/\D/g, "") || "x"}%`))!);
    const pii = c.get("staff").permissions.has("customers.pii");
    const rows = await getDb(c.env.DB)
      .select({ t: schema.tickets, cu: { name: schema.customers.name, phone: schema.customers.phone } })
      .from(schema.tickets)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.tickets.customerId))
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(schema.tickets.staffUnread), desc(schema.tickets.lastMessageAt))
      .limit(200);
    const counts = await c.env.DB.prepare("SELECT status, count(*) n, sum(staff_unread) u FROM tickets GROUP BY status").all<{ status: string; n: number; u: number }>();
    return c.json({
      counts: Object.fromEntries(counts.results.map((r) => [r.status, { total: r.n, unread: r.u }])),
      items: rows.map(({ t, cu }) => ({ id: t.id, number: t.number, subject: t.subject, category: t.category, categoryLabel: TICKET_CATEGORY_AR[t.category], status: t.status, statusLabel: TICKET_STATUS_AR[t.status], priority: t.priority, unread: t.staffUnread, lastMessageAt: t.lastMessageAt, createdAt: t.createdAt, customer: { name: cu.name, phone: pii ? cu.phone : maskPhone(cu.phone) } })),
    });
  })
  .get("/support/:id", requireStaff("support.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(eq(schema.tickets.id, c.req.param("id"))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    if (t.staffUnread) await db.update(schema.tickets).set({ staffUnread: false }).where(eq(schema.tickets.id, t.id));
    const [cu, order, others] = await Promise.all([
      db.select().from(schema.customers).where(eq(schema.customers.id, t.customerId)).get(),
      t.orderId ? db.select({ id: schema.orders.id, number: schema.orders.number, status: schema.orders.status, total: schema.orders.totalHalalas }).from(schema.orders).where(eq(schema.orders.id, t.orderId)).get() : null,
      c.env.DB.prepare("SELECT count(*) n FROM orders WHERE customer_id=? AND status IN ('paid','processing','delivered')").bind(t.customerId).first<{ n: number }>(),
    ]);
    const pii = c.get("staff").permissions.has("customers.pii");
    return c.json({
      id: t.id, number: t.number, subject: t.subject, category: t.category, categoryLabel: TICKET_CATEGORY_AR[t.category], status: t.status, statusLabel: TICKET_STATUS_AR[t.status], priority: t.priority, createdAt: t.createdAt,
      customer: cu ? { id: cu.id, name: cu.name, phone: pii ? cu.phone : maskPhone(cu.phone), orders: others?.n ?? 0 } : null,
      order: order ? { ...order, total: order.total / 100 } : null,
      messages: await ticketMessages(c.env, t.id, true),
    });
  })
  .post("/support/:id/messages", requireStaff("support.edit"), async (c) => {
    const b = await parseJson(c, z.object({ body: z.string().trim().min(1).max(4000), internal: z.boolean().default(false), close: z.boolean().default(false) }));
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(eq(schema.tickets.id, c.req.param("id"))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    const staff = c.get("staff");
    const now = Date.now();
    await db.batch([
      db.insert(schema.ticketMessages).values({ id: newId(), ticketId: t.id, authorType: "staff", authorName: staff.name, body: b.body, internal: b.internal, createdAt: now }),
      b.internal
        ? db.update(schema.tickets).set({ lastMessageAt: t.lastMessageAt }).where(eq(schema.tickets.id, t.id))
        : db.update(schema.tickets).set({ status: b.close ? "closed" : "answered", customerUnread: true, staffUnread: false, lastMessageAt: now, closedAt: b.close ? now : null, assignedStaffId: t.assignedStaffId ?? staff.id }).where(eq(schema.tickets.id, t.id)),
    ]);
    if (!b.internal) await notifyTicketReply(c.env, t.id).catch((e) => console.error("ticket notify", e));
    return c.json({ ok: true }, 201);
  })
  .patch("/support/:id", requireStaff("support.edit"), async (c) => {
    const b = await parseJson(c, z.object({ status: z.enum(["open", "answered", "closed"]).optional(), priority: z.enum(["normal", "high"]).optional() }));
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(eq(schema.tickets.id, c.req.param("id"))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    await db.update(schema.tickets).set({ ...b, ...(b.status === "closed" ? { closedAt: Date.now() } : b.status ? { closedAt: null } : {}) }).where(eq(schema.tickets.id, t.id));
    if (b.status && b.status !== t.status) await db.insert(schema.ticketMessages).values({ id: newId(), ticketId: t.id, authorType: "system", authorName: c.get("staff").name, body: b.status === "closed" ? `أُغلقت التذكرة بواسطة ${c.get("staff").name}` : `أُعيد فتح التذكرة بواسطة ${c.get("staff").name}`, createdAt: Date.now() });
    await audit(c, "ticket.update", "ticket", t.id, { status: t.status, priority: t.priority }, b);
    return c.json({ ok: true });
  });
