import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { rateLimit } from "../../lib/ratelimit";
import { requireCustomer } from "../../lib/session";
import { pushToStaff } from "../../lib/push";
import { nextTicketNumber, TICKET_CATEGORY_AR, TICKET_STATUS_AR, ticketMessages } from "../../lib/support";

const body = z.string().trim().min(2, "اكتب رسالتك").max(4000);

export const storeSupport = new Hono<AppEnv>()
  .get("/support/tickets", requireCustomer(), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.tickets).where(eq(schema.tickets.customerId, c.get("customer").id)).orderBy(desc(schema.tickets.lastMessageAt)).limit(100);
    return c.json(rows.map((t) => ({ number: t.number, subject: t.subject, category: t.category, categoryLabel: TICKET_CATEGORY_AR[t.category], status: t.status, statusLabel: TICKET_STATUS_AR[t.status], unread: t.customerUnread, lastMessageAt: t.lastMessageAt, createdAt: t.createdAt })));
  })
  .post("/support/tickets", requireCustomer(), async (c) => {
    const b = await parseJson(c, z.object({ subject: z.string().trim().min(3, "اكتب عنوانًا واضحًا").max(120), category: z.enum(["order", "activation", "payment", "refund", "other"]).default("other"), orderNumber: z.number().int().positive().nullish(), body }));
    const me = c.get("customer");
    await rateLimit(c.env.DB, `ticket:${me.id}`, 5, 60 * 60_000);
    const db = getDb(c.env.DB);
    let orderId: string | null = null;
    if (b.orderNumber) {
      const o = await db.select({ id: schema.orders.id }).from(schema.orders).where(and(eq(schema.orders.number, b.orderNumber), eq(schema.orders.customerId, me.id))).get();
      if (!o) throw new ApiError(422, "invalid_order", "رقم الطلب غير موجود في حسابك");
      orderId = o.id;
    }
    const id = newId();
    const number = await nextTicketNumber(c.env.DB);
    const now = Date.now();
    await db.batch([
      db.insert(schema.tickets).values({ id, number, customerId: me.id, orderId, subject: b.subject, category: b.category, status: "open", staffUnread: true, lastMessageAt: now }),
      db.insert(schema.ticketMessages).values({ id: newId(), ticketId: id, authorType: "customer", authorName: null, body: b.body, createdAt: now }),
    ]);
    c.executionCtx.waitUntil(pushToStaff(c.env, { title: `💬 تذكرة دعم جديدة #${number}`, body: `${b.subject}\n${b.body}`.slice(0, 300), url: `/support/${id}`, tag: `ticket-${id}` }, "support.edit").catch(() => {}));
    return c.json({ number }, 201);
  })
  .get("/support/tickets/:number", requireCustomer(), async (c) => {
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(and(eq(schema.tickets.number, Number(c.req.param("number"))), eq(schema.tickets.customerId, c.get("customer").id))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    if (t.customerUnread) await db.update(schema.tickets).set({ customerUnread: false }).where(eq(schema.tickets.id, t.id));
    const order = t.orderId ? await db.select({ number: schema.orders.number }).from(schema.orders).where(eq(schema.orders.id, t.orderId)).get() : null;
    return c.json({
      number: t.number, subject: t.subject, category: t.category, categoryLabel: TICKET_CATEGORY_AR[t.category], status: t.status, statusLabel: TICKET_STATUS_AR[t.status], orderNumber: order?.number ?? null, createdAt: t.createdAt,
      messages: (await ticketMessages(c.env, t.id, false)).map(({ internal: _i, ...m }) => m),
    });
  })
  .post("/support/tickets/:number/messages", requireCustomer(), async (c) => {
    const b = await parseJson(c, z.object({ body }));
    const me = c.get("customer");
    await rateLimit(c.env.DB, `ticket-msg:${me.id}`, 30, 60 * 60_000);
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(and(eq(schema.tickets.number, Number(c.req.param("number"))), eq(schema.tickets.customerId, me.id))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    const now = Date.now();
    await db.batch([
      db.insert(schema.ticketMessages).values({ id: newId(), ticketId: t.id, authorType: "customer", body: b.body, createdAt: now }),
      // A customer reply re-opens a closed or answered ticket.
      db.update(schema.tickets).set({ status: "open", staffUnread: true, lastMessageAt: now, closedAt: null }).where(eq(schema.tickets.id, t.id)),
    ]);
    return c.json({ ok: true }, 201);
  })
  .post("/support/tickets/:number/close", requireCustomer(), async (c) => {
    const db = getDb(c.env.DB);
    const t = await db.select().from(schema.tickets).where(and(eq(schema.tickets.number, Number(c.req.param("number"))), eq(schema.tickets.customerId, c.get("customer").id))).get();
    if (!t) throw new ApiError(404, "not_found", "التذكرة غير موجودة");
    const now = Date.now();
    await db.batch([
      db.update(schema.tickets).set({ status: "closed", closedAt: now }).where(eq(schema.tickets.id, t.id)),
      db.insert(schema.ticketMessages).values({ id: newId(), ticketId: t.id, authorType: "system", body: "أغلق العميل التذكرة", createdAt: now }),
    ]);
    return c.json({ ok: true });
  })
  .get("/support/unread", requireCustomer(), async (c) => {
    const r = await c.env.DB.prepare("SELECT count(*) n FROM tickets WHERE customer_id=? AND customer_unread=1").bind(c.get("customer").id).first<{ n: number }>();
    return c.json({ unread: r?.n ?? 0 });
  });
