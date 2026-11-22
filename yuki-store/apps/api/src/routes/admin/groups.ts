import { asc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";

const groupInput = z.object({
  name: z.string().trim().min(2).max(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#C9A04A"),
  discountPercent: z.number().int().min(0).max(90).default(0),
  note: z.string().max(300).default(""),
});

export const adminGroups = new Hono<AppEnv>()
  .get("/customer-groups", requireStaff("customers.view"), async (c) => {
    const [rows, stats] = await Promise.all([
      getDb(c.env.DB).select().from(schema.customerGroups).orderBy(asc(schema.customerGroups.createdAt)),
      c.env.DB.prepare(
        "SELECT c.group_id g, count(DISTINCT c.id) members, count(o.id) orders, coalesce(sum(o.total_halalas),0) revenue, coalesce(sum(o.group_discount_halalas),0) disc FROM customers c LEFT JOIN orders o ON o.customer_id=c.id AND o.status IN ('paid','processing','delivered') WHERE c.group_id IS NOT NULL GROUP BY c.group_id",
      ).all<{ g: string; members: number; orders: number; revenue: number; disc: number }>(),
    ]);
    return c.json(rows.map((g) => { const s = stats.results.find((x) => x.g === g.id); return { ...g, members: s?.members ?? 0, orders: s?.orders ?? 0, revenue: (s?.revenue ?? 0) / 100, discountGiven: (s?.disc ?? 0) / 100 }; }));
  })
  .post("/customer-groups", requireStaff("customers.edit"), async (c) => {
    const row = { ...(await parseJson(c, groupInput)), id: newId() };
    await getDb(c.env.DB).insert(schema.customerGroups).values(row);
    await audit(c, "group.create", "customer_group", row.id, null, row);
    return c.json(row, 201);
  })
  .put("/customer-groups/:id", requireStaff("customers.edit"), async (c) => {
    const b = await parseJson(c, groupInput);
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.customerGroups).where(eq(schema.customerGroups.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "المجموعة غير موجودة");
    await db.update(schema.customerGroups).set(b).where(eq(schema.customerGroups.id, before.id));
    await audit(c, "group.update", "customer_group", before.id, before, b);
    return c.json({ ok: true });
  })
  .delete("/customer-groups/:id", requireStaff("customers.edit"), async (c) => {
    const id = c.req.param("id");
    await c.env.DB.batch([c.env.DB.prepare("UPDATE customers SET group_id=NULL WHERE group_id=?").bind(id), c.env.DB.prepare("DELETE FROM customer_groups WHERE id=?").bind(id)]);
    await audit(c, "group.delete", "customer_group", id);
    return c.json({ ok: true });
  })
  /** Assign (or clear with null) the group of many customers at once. */
  .post("/customers/bulk-group", requireStaff("customers.edit"), async (c) => {
    const b = await parseJson(c, z.object({ ids: z.array(z.string()).min(1).max(500), groupId: z.string().nullable() }));
    const db = getDb(c.env.DB);
    if (b.groupId && !(await db.select().from(schema.customerGroups).where(eq(schema.customerGroups.id, b.groupId)).get())) throw new ApiError(404, "not_found", "المجموعة غير موجودة");
    await db.update(schema.customers).set({ groupId: b.groupId }).where(inArray(schema.customers.id, b.ids));
    await audit(c, "customer.bulk_group", "customer", null, null, b);
    return c.json({ updated: b.ids.length });
  });
