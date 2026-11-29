import { passwordSchema } from "./auth";
import { and, count, desc, eq, like, lt, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ALL_PERMISSIONS, type Permission } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { hashPassword, newId, randomToken } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, isUniqueError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";

const permissionList = z.array(z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]]));

const publicStaff = (s: typeof schema.staff.$inferSelect) => ({
  id: s.id,
  email: s.email,
  name: s.name,
  roleId: s.roleId,
  totpEnabled: s.totpEnabled,
  isActive: s.isActive,
  lastLoginAt: s.lastLoginAt,
  createdAt: s.createdAt,
});

export const adminStaff = new Hono<AppEnv>()
  // ─── Roles ───
  .get("/roles", requireStaff("staff.manage"), async (c) => {
    const db = getDb(c.env.DB);
    const roles = await db.select().from(schema.roles).orderBy(schema.roles.createdAt);
    const counts = await db.select({ roleId: schema.staff.roleId, n: count() }).from(schema.staff).groupBy(schema.staff.roleId);
    return c.json(roles.map((r) => ({ ...r, members: counts.find((x) => x.roleId === r.id)?.n ?? 0 })));
  })
  .post("/roles", requireStaff("staff.manage"), async (c) => {
    const body = await parseJson(c, z.object({ name: z.string().min(2).max(60), permissions: permissionList }));
    const role = { id: newId(), name: body.name, permissions: body.permissions, isOwner: false };
    try {
      await getDb(c.env.DB).insert(schema.roles).values(role);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate", "يوجد دور بنفس الاسم");
      throw e;
    }
    await audit(c, "role.create", "role", role.id, null, role);
    return c.json(role, 201);
  })
  .patch("/roles/:id", requireStaff("staff.manage"), async (c) => {
    const body = await parseJson(c, z.object({ name: z.string().min(2).max(60).optional(), permissions: permissionList.optional() }));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.roles).where(eq(schema.roles.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "الدور غير موجود");
    if (before.isOwner) throw new ApiError(403, "owner_role", "لا يمكن تعديل دور المالك");
    await db.update(schema.roles).set(body).where(eq(schema.roles.id, before.id));
    await audit(c, "role.update", "role", before.id, before, body);
    return c.json({ ok: true });
  })
  .delete("/roles/:id", requireStaff("staff.manage"), async (c) => {
    const db = getDb(c.env.DB);
    const role = await db.select().from(schema.roles).where(eq(schema.roles.id, c.req.param("id"))).get();
    if (!role) throw new ApiError(404, "not_found", "الدور غير موجود");
    if (role.isOwner) throw new ApiError(403, "owner_role", "لا يمكن حذف دور المالك");
    const used = await db.select({ n: count() }).from(schema.staff).where(eq(schema.staff.roleId, role.id)).get();
    if ((used?.n ?? 0) > 0) throw new ApiError(409, "role_in_use", "الدور مسند لموظفين، انقلهم لدور آخر أولًا");
    await db.delete(schema.roles).where(eq(schema.roles.id, role.id));
    await audit(c, "role.delete", "role", role.id, role, null);
    return c.json({ ok: true });
  })

  // ─── Staff ───
  .get("/staff", requireStaff("staff.manage"), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.staff).orderBy(schema.staff.createdAt);
    return c.json(rows.map(publicStaff));
  })
  /** Creates a staff account with a one-time temporary password (shown once). 2FA enrolment is forced at first login. */
  .post("/staff", requireStaff("staff.manage"), async (c) => {
    const body = await parseJson(c, z.object({ name: z.string().min(2).max(80), email: z.string().email(), roleId: z.string() }));
    const db = getDb(c.env.DB);
    const role = await db.select().from(schema.roles).where(eq(schema.roles.id, body.roleId)).get();
    if (!role) throw new ApiError(422, "bad_role", "الدور غير موجود");
    if (role.isOwner && !c.get("staff").isOwner) throw new ApiError(403, "forbidden", "فقط المالك يمنح دور المالك");
    const tempPassword = `Yk-${randomToken(6)}9`;
    const row = { id: newId(), name: body.name, email: body.email.toLowerCase(), roleId: role.id, passwordHash: await hashPassword(tempPassword) };
    try {
      await db.insert(schema.staff).values(row);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate", "البريد مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "staff.create", "staff", row.id, null, { name: row.name, email: row.email, roleId: row.roleId });
    return c.json({ id: row.id, tempPassword }, 201);
  })
  .patch("/staff/:id", requireStaff("staff.manage"), async (c) => {
    const body = await parseJson(
      c,
      z.object({ name: z.string().min(2).max(80).optional(), roleId: z.string().optional(), isActive: z.boolean().optional(), reset2fa: z.boolean().optional(), password: passwordSchema.optional() }),
    );
    const db = getDb(c.env.DB);
    const me = c.get("staff");
    const target = await db.select().from(schema.staff).where(eq(schema.staff.id, c.req.param("id"))).get();
    if (!target) throw new ApiError(404, "not_found", "الموظف غير موجود");
    const targetRole = await db.select().from(schema.roles).where(eq(schema.roles.id, target.roleId)).get();
    if (targetRole?.isOwner && !me.isOwner) throw new ApiError(403, "forbidden", "لا يمكن تعديل حساب المالك");
    if (target.id === me.id && body.password) throw new ApiError(422, "self_change", "غيّر كلمة مرورك من «تغيير كلمة المرور» مع إدخال الحالية");
    if (target.id === me.id && (body.isActive === false || body.roleId)) throw new ApiError(422, "self_change", "لا يمكنك تعطيل حسابك أو تغيير دورك");
    if (body.roleId) {
      const r = await db.select().from(schema.roles).where(eq(schema.roles.id, body.roleId)).get();
      if (!r) throw new ApiError(422, "bad_role", "الدور غير موجود");
      if (r.isOwner && !me.isOwner) throw new ApiError(403, "forbidden", "فقط المالك يمنح دور المالك");
    }
    const patch: Partial<typeof schema.staff.$inferInsert> = {};
    if (body.name) patch.name = body.name;
    if (body.roleId) patch.roleId = body.roleId;
    if (body.isActive !== undefined) patch.isActive = body.isActive;
    if (body.reset2fa) Object.assign(patch, { totpEnabled: false, totpSecret: null });
    if (body.password) patch.passwordHash = await hashPassword(body.password);
    await db.update(schema.staff).set(patch).where(eq(schema.staff.id, target.id));
    if (body.isActive === false || body.reset2fa || body.roleId || body.password) await db.delete(schema.staffSessions).where(eq(schema.staffSessions.staffId, target.id));
    await audit(c, "staff.update", "staff", target.id, publicStaff(target), { ...body, password: body.password ? "[changed]" : undefined });
    return c.json({ ok: true });
  })

  // ─── Audit log ───
  .get("/audit", requireStaff("audit.view"), async (c) => {
    const q = c.req.query();
    const where: SQL[] = [];
    if (q.entityType) where.push(eq(schema.auditLog.entityType, q.entityType));
    if (q.entityId) where.push(eq(schema.auditLog.entityId, q.entityId));
    if (q.actorId) where.push(eq(schema.auditLog.actorId, q.actorId));
    if (q.action) where.push(like(schema.auditLog.action, `${q.action}%`));
    if (q.before) where.push(lt(schema.auditLog.id, Number(q.before)));
    const limit = Math.min(Number(q.limit) || 50, 200);
    const rows = await getDb(c.env.DB)
      .select()
      .from(schema.auditLog)
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(schema.auditLog.id))
      .limit(limit);
    return c.json({ items: rows, nextBefore: rows.length === limit ? rows[rows.length - 1]!.id : null });
  });
