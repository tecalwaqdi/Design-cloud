import { getSetting, putSetting } from "../../lib/settings";
import { count, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { ALL_PERMISSIONS, PERMISSIONS } from "@lufy/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { decryptField, encryptField, hashPassword, newId, newTotpSecret, safeEqual, verifyPassword, verifyTotp } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, clientIp, parseJson } from "../../lib/http";
import { rateLimit } from "../../lib/ratelimit";
import { createStaffSession, endStaffSession, loadStaffSession, requireStaff } from "../../lib/session";

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60_000;

export const passwordSchema = z
  .string()
  .min(10, "كلمة المرور 10 أحرف على الأقل")
  .max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "كلمة المرور يجب أن تحتوي حروفًا وأرقامًا");

/** Store-wide admin security policy. */
export const adminSecuritySchema = z.object({ require2fa: z.boolean().default(true) });

export const adminAuth = new Hono<AppEnv>()
  /** Is the store initialised (has an owner)? */
  .get("/setup", async (c) => {
    const r = await getDb(c.env.DB).select({ n: count() }).from(schema.staff).get();
    return c.json({ needsSetup: (r?.n ?? 0) === 0 });
  })

  /** Create the first owner. Requires SETUP_TOKEN and an empty staff table. */
  .post("/setup", async (c) => {
    await rateLimit(c.env.DB, `setup:${clientIp(c)}`, 5, 3600_000);
    const body = await parseJson(
      c,
      z.object({ token: z.string(), name: z.string().min(2).max(80), email: z.string().email(), password: passwordSchema }),
    );
    if (!c.env.SETUP_TOKEN || !safeEqual(body.token, c.env.SETUP_TOKEN)) throw new ApiError(403, "bad_setup_token", "رمز التهيئة غير صحيح");
    const db = getDb(c.env.DB);
    const existing = await db.select({ n: count() }).from(schema.staff).get();
    if ((existing?.n ?? 0) > 0) throw new ApiError(409, "already_setup", "تمت تهيئة المتجر مسبقًا");

    const ownerRoleId = newId();
    const staffId = newId();
    await db.batch([
      db.insert(schema.roles).values({ id: ownerRoleId, name: "المالك", permissions: ALL_PERMISSIONS, isOwner: true }),
      db.insert(schema.staff).values({
        id: staffId,
        email: body.email.toLowerCase(),
        name: body.name,
        passwordHash: await hashPassword(body.password),
        roleId: ownerRoleId,
      }),
    ]);
    await createStaffSession(c, staffId, "2fa_setup");
    return c.json({ ok: true, next: "2fa_setup" }, 201);
  })

  .post("/login", async (c) => {
    const ip = clientIp(c);
    await rateLimit(c.env.DB, `admin-login:${ip}`, 20, 15 * 60_000);
    const body = await parseJson(c, z.object({ email: z.string().email(), password: z.string().min(1).max(200) }));
    const db = getDb(c.env.DB);
    const user = await db.select().from(schema.staff).where(eq(schema.staff.email, body.email.toLowerCase())).get();
    const invalid = () => new ApiError(401, "invalid_credentials", "البريد أو كلمة المرور غير صحيحة");
    if (!user || !user.isActive) {
      await hashPassword(body.password); // equalise timing
      throw invalid();
    }
    if (user.lockedUntil && user.lockedUntil > Date.now()) throw new ApiError(423, "locked", "الحساب مقفل مؤقتًا بسبب محاولات خاطئة");
    if (!(await verifyPassword(body.password, user.passwordHash))) {
      const failed = user.failedLogins + 1;
      await db
        .update(schema.staff)
        .set({ failedLogins: failed >= MAX_FAILED ? 0 : failed, lockedUntil: failed >= MAX_FAILED ? Date.now() + LOCK_MS : null })
        .where(eq(schema.staff.id, user.id));
      throw invalid();
    }
    await db.update(schema.staff).set({ failedLogins: 0, lockedUntil: null }).where(eq(schema.staff.id, user.id));
    const sec = await getSetting(c.env.DB, "admin_security", adminSecuritySchema, { require2fa: true });
    // 2FA: asked when the user enabled it; enrolment is forced only while the store requires 2FA.
    const stage = user.totpEnabled ? "2fa_pending" : sec.require2fa ? "2fa_setup" : "active";
    await createStaffSession(c, user.id, stage);
    if (stage === "active") {
      await db.update(schema.staff).set({ lastLoginAt: Date.now() }).where(eq(schema.staff.id, user.id));
      await audit(c, "staff.login", "staff", user.id, null, { method: "password" });
    }
    return c.json({ ok: true, next: stage });
  })

  /** Admin security policy (owner / staff managers). Turning 2FA off also clears every user's authenticator. */
  .get("/security", requireStaff("staff.manage"), async (c) => c.json(await getSetting(c.env.DB, "admin_security", adminSecuritySchema, { require2fa: true })))
  .put("/security", requireStaff("staff.manage"), async (c) => {
    const b = await parseJson(c, adminSecuritySchema);
    const before = await getSetting(c.env.DB, "admin_security", adminSecuritySchema, { require2fa: true });
    await putSetting(c.env.DB, "admin_security", b);
    if (!b.require2fa) await c.env.DB.prepare("UPDATE staff SET totp_enabled=0, totp_secret=NULL").run();
    await audit(c, "settings.admin_security", "settings", "admin_security", before, b);
    return c.json(b);
  })

  /** Begin mandatory 2FA enrolment: returns a fresh secret + otpauth URI. */
  .post("/2fa/setup", async (c) => {
    const row = await loadStaffSession(c);
    if (!row || row.session.stage !== "2fa_setup") throw new ApiError(401, "unauthenticated", "انتهت الجلسة، سجّل الدخول مجددًا");
    const secret = newTotpSecret();
    await getDb(c.env.DB)
      .update(schema.staff)
      .set({ totpSecret: await encryptField(c.env.DATA_KEY, secret), totpEnabled: false })
      .where(eq(schema.staff.id, row.staff.id));
    const label = encodeURIComponent(`LUFY STORE:${row.staff.email}`);
    return c.json({ secret, otpauth: `otpauth://totp/${label}?secret=${secret}&issuer=LUFY%20STORE&digits=6&period=30` });
  })

  /** Confirms enrolment (2fa_setup) or completes login (2fa_pending). */
  .post("/2fa/verify", async (c) => {
    await rateLimit(c.env.DB, `admin-2fa:${clientIp(c)}`, 10, 15 * 60_000);
    const { code } = await parseJson(c, z.object({ code: z.string().regex(/^\d{6}$/, "رمز من 6 أرقام") }));
    const row = await loadStaffSession(c);
    if (!row || row.session.stage === "active") throw new ApiError(401, "unauthenticated", "انتهت الجلسة، سجّل الدخول مجددًا");
    if (!row.staff.totpSecret) throw new ApiError(400, "no_2fa", "ابدأ إعداد المصادقة الثنائية أولًا");
    const secret = await decryptField(c.env.DATA_KEY, row.staff.totpSecret);
    if (!(await verifyTotp(secret, code))) throw new ApiError(401, "bad_code", "الرمز غير صحيح");
    const db = getDb(c.env.DB);
    await db.delete(schema.staffSessions).where(eq(schema.staffSessions.id, row.session.id));
    await db.update(schema.staff).set({ totpEnabled: true, lastLoginAt: Date.now() }).where(eq(schema.staff.id, row.staff.id));
    await createStaffSession(c, row.staff.id, "active");
    c.set("staff", { id: row.staff.id, name: row.staff.name, email: row.staff.email, roleId: row.role.id, isOwner: row.role.isOwner, permissions: new Set(), sessionId: "" });
    await audit(c, row.session.stage === "2fa_setup" ? "staff.2fa_enabled" : "staff.login", "staff", row.staff.id);
    return c.json({ ok: true });
  })

  .post("/logout", async (c) => {
    await endStaffSession(c);
    return c.json({ ok: true });
  })

  .get("/me", requireStaff(), async (c) => {
    const s = c.get("staff");
    return c.json({ id: s.id, name: s.name, email: s.email, isOwner: s.isOwner, permissions: [...s.permissions] });
  })

  .post("/change-password", requireStaff(), async (c) => {
    const body = await parseJson(c, z.object({ current: z.string(), next: passwordSchema }));
    const db = getDb(c.env.DB);
    const me = await db.select().from(schema.staff).where(eq(schema.staff.id, c.get("staff").id)).get();
    if (!me || !(await verifyPassword(body.current, me.passwordHash))) throw new ApiError(401, "invalid_credentials", "كلمة المرور الحالية غير صحيحة");
    await db.update(schema.staff).set({ passwordHash: await hashPassword(body.next) }).where(eq(schema.staff.id, me.id));
    // revoke all other sessions
    const sessions = await db.select({ id: schema.staffSessions.id }).from(schema.staffSessions).where(eq(schema.staffSessions.staffId, me.id));
    for (const s of sessions) if (s.id !== c.get("staff").sessionId) await db.delete(schema.staffSessions).where(eq(schema.staffSessions.id, s.id));
    await audit(c, "staff.password_changed", "staff", me.id);
    return c.json({ ok: true });
  })

  .get("/permissions", requireStaff(), (c) => c.json(PERMISSIONS));
