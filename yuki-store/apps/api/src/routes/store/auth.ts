import { and, eq, gt, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { normalizePhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { hmacHex, newId, numericCode, randomToken, safeEqual } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, clientIp, parseJson } from "../../lib/http";
import { resolveOtpProviders } from "../../lib/otp";
import { rateLimit } from "../../lib/ratelimit";
import { createCustomerSession, endCustomerSession, requireCustomer } from "../../lib/session";
import { DEFAULT_OTP_SETTINGS, getSetting, otpSettingsSchema } from "../../lib/settings";
import { DEFAULT_WA, getWaConfig, loginMessage, whatsappSettingsSchema } from "../../lib/whatsapp";
import { DEFAULT_THEME, themeSettingsSchema } from "@yuki/shared";
import { referrerFromCookie } from "../../lib/loyalty";
import { syncReviewAuthor } from "../../lib/reviews";

/** WhatsApp inbound login is offered only when the webhook is fully wired. */
async function waLoginAvailable(env: AppEnv["Bindings"]) {
  const s = await getSetting(env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
  const cfg = await getWaConfig(env);
  return cfg && s.inboundLogin && s.businessPhone && s.appSecretEnc && s.webhookVerifiedAt ? s : null;
}

async function upsertCustomerLogin(c: import("hono").Context<AppEnv>, phone: string, name?: string | null) {
  const db = getDb(c.env.DB);
  let customer = await db.select().from(schema.customers).where(eq(schema.customers.phone, phone)).get();
  let isNew = false;
  if (!customer) {
    isNew = true;
    const row = { id: newId(), phone, name: name ?? null, referralCode: randomToken(4).toUpperCase(), referredBy: await referrerFromCookie(c.env, c.req.header("cookie")), lastLoginAt: Date.now() };
    await db.insert(schema.customers).values(row);
    customer = (await db.select().from(schema.customers).where(eq(schema.customers.id, row.id)).get())!;
  } else {
    if (customer.isBlocked) throw new ApiError(403, "blocked", "الحساب موقوف، تواصل مع الدعم");
    await db.update(schema.customers).set({ lastLoginAt: Date.now() }).where(eq(schema.customers.id, customer.id));
  }
  await createCustomerSession(c, customer.id);
  return { isNew, customer: { id: customer.id, name: customer.name, phone: customer.phone } };
}

const MAX_ATTEMPTS = 5;

export const storeAuth = new Hono<AppEnv>()
  .get("/methods", async (c) => {
    const s = await waLoginAvailable(c.env);
    return c.json({ whatsappInbound: !!s, sms: true });
  })

  /** Step 1 of WhatsApp login: a fresh code + wa.me link. The customer sends it from their own WhatsApp. */
  .post("/wa/start", async (c) => {
    const s = await waLoginAvailable(c.env);
    if (!s) throw new ApiError(503, "wa_login_unavailable", "الدخول عبر واتساب غير متاح حاليًا");
    await rateLimit(c.env.DB, `wa-start:${clientIp(c)}`, 20, 3600_000);
    const db = getDb(c.env.DB);
    let code = "";
    let hash = "";
    for (let i = 0; i < 8; i++) {
      code = numericCode(6);
      hash = await hmacHex(c.env.DATA_KEY, `wa:${code}`);
      const clash = await db.select({ id: schema.otpChallenges.id }).from(schema.otpChallenges).where(and(eq(schema.otpChallenges.codeHash, hash), isNull(schema.otpChallenges.consumedAt), gt(schema.otpChallenges.expiresAt, Date.now()))).get();
      if (!clash) break;
    }
    const id = newId();
    await db.insert(schema.otpChallenges).values({ id, phone: "", codeHash: hash, channel: "wa_inbound", provider: "whatsapp_inbound", ip: clientIp(c), expiresAt: Date.now() + 10 * 60_000 });
    const theme = await getSetting(c.env.DB, "theme", themeSettingsSchema, DEFAULT_THEME);
    const text = loginMessage(theme.storeName.ar, code);
    return c.json({ challengeId: id, code, text, link: `https://wa.me/${s.businessPhone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, expiresInSec: 600 });
  })

  /** Step 2: the browser polls; once the code arrived from WhatsApp, the session is issued (once). */
  .get("/wa/status/:id", async (c) => {
    await rateLimit(c.env.DB, `wa-poll:${clientIp(c)}`, 600, 10 * 60_000);
    const ch = await getDb(c.env.DB).select().from(schema.otpChallenges).where(and(eq(schema.otpChallenges.id, c.req.param("id")), eq(schema.otpChallenges.channel, "wa_inbound"))).get();
    if (!ch || ch.consumedAt) return c.json({ status: "invalid" });
    if (!ch.verifiedPhone) return c.json({ status: ch.expiresAt < Date.now() ? "expired" : "pending" });
    const claimed = await c.env.DB.prepare("UPDATE otp_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL RETURNING id").bind(Date.now(), ch.id).first();
    if (!claimed) return c.json({ status: "invalid" });
    const r = await upsertCustomerLogin(c, ch.verifiedPhone);
    return c.json({ status: "ok", ...r });
  })
  .post("/otp/request", async (c) => {
    const body = await parseJson(c, z.object({ phone: z.string().max(30), channel: z.enum(["whatsapp", "sms"]).optional() }));
    const cfg = await getSetting(c.env.DB, "otp", otpSettingsSchema, DEFAULT_OTP_SETTINGS);
    const phone = normalizePhone(body.phone);
    if (!phone) throw new ApiError(422, "bad_phone", "رقم الجوال غير صحيح");
    if (!cfg.allowedCountryCodes.some((cc) => phone.startsWith("+" + cc))) throw new ApiError(422, "country_not_allowed", "التسجيل متاح لأرقام الدول المدعومة فقط");

    const ip = clientIp(c);
    await rateLimit(c.env.DB, `otp-ip:${ip}`, cfg.maxSendsPerIpPerHour, 3600_000);
    await rateLimit(c.env.DB, `otp-phone:${phone}`, cfg.maxSendsPerPhonePer15m, 15 * 60_000);

    const providers = await resolveOtpProviders(c.env, body.channel ?? cfg.preferredChannel);
    if (!providers.length) throw new ApiError(503, "otp_unavailable", "خدمة التحقق غير مهيأة حاليًا");

    const code = numericCode(6);
    const db = getDb(c.env.DB);
    // invalidate older open challenges for this phone
    await db.update(schema.otpChallenges).set({ consumedAt: Date.now() }).where(and(eq(schema.otpChallenges.phone, phone), isNull(schema.otpChallenges.consumedAt)));

    let used = null as (typeof providers)[number] | null;
    for (const p of providers) {
      const r = await p.send(phone, code);
      await db.insert(schema.messageLog).values({ id: newId(), channel: p.channel, provider: p.name, to: phone, purpose: "otp", status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
      if (r.ok) {
        used = p;
        break;
      }
    }
    if (!used) throw new ApiError(503, "otp_send_failed", "تعذر إرسال الرمز، حاول لاحقًا");

    const challengeId = newId();
    await db.insert(schema.otpChallenges).values({
      id: challengeId,
      phone,
      codeHash: await hmacHex(c.env.DATA_KEY, `${challengeId}:${code}`),
      channel: used.channel,
      provider: used.name,
      ip,
      expiresAt: Date.now() + cfg.codeTtlMinutes * 60_000,
    });
    const echo = c.env.ENVIRONMENT !== "production" && c.env.DEV_OTP_ECHO === "true" && used.channel === "console";
    return c.json({ challengeId, channel: used.channel, expiresInSec: cfg.codeTtlMinutes * 60, ...(echo ? { devCode: code } : {}) });
  })

  .post("/otp/verify", async (c) => {
    const body = await parseJson(c, z.object({ challengeId: z.string(), code: z.string().regex(/^\d{6}$/, "الرمز 6 أرقام"), name: z.string().max(80).optional() }));
    await rateLimit(c.env.DB, `otp-verify:${clientIp(c)}`, 30, 15 * 60_000);
    const db = getDb(c.env.DB);
    const ch = await db
      .select()
      .from(schema.otpChallenges)
      .where(and(eq(schema.otpChallenges.id, body.challengeId), isNull(schema.otpChallenges.consumedAt), gt(schema.otpChallenges.expiresAt, Date.now())))
      .get();
    if (!ch) throw new ApiError(410 as 400, "otp_expired", "انتهت صلاحية الرمز، اطلب رمزًا جديدًا");
    if (ch.attempts >= MAX_ATTEMPTS) throw new ApiError(429, "otp_locked", "تجاوزت عدد المحاولات، اطلب رمزًا جديدًا");

    // Count the attempt atomically before comparing (prevents parallel guessing).
    const bumped = await c.env.DB.prepare("UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ? AND attempts < ? RETURNING attempts").bind(ch.id, MAX_ATTEMPTS).first();
    if (!bumped) throw new ApiError(429, "otp_locked", "تجاوزت عدد المحاولات، اطلب رمزًا جديدًا");

    const expected = await hmacHex(c.env.DATA_KEY, `${ch.id}:${body.code}`);
    if (!safeEqual(expected, ch.codeHash)) throw new ApiError(401, "otp_invalid", "الرمز غير صحيح");

    const consumed = await c.env.DB.prepare("UPDATE otp_challenges SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL RETURNING id").bind(Date.now(), ch.id).first();
    if (!consumed) throw new ApiError(410 as 400, "otp_expired", "استُخدم هذا الرمز مسبقًا");

    let customer = await db.select().from(schema.customers).where(eq(schema.customers.phone, ch.phone)).get();
    let isNew = false;
    if (!customer) {
      isNew = true;
      const row = { id: newId(), phone: ch.phone, name: body.name ?? null, referralCode: randomToken(4).toUpperCase(), referredBy: await referrerFromCookie(c.env, c.req.header("cookie")), lastLoginAt: Date.now() };
      await db.insert(schema.customers).values(row);
      customer = (await db.select().from(schema.customers).where(eq(schema.customers.id, row.id)).get())!;
    } else {
      if (customer.isBlocked) throw new ApiError(403, "blocked", "الحساب موقوف، تواصل مع الدعم");
      const name = !customer.name?.trim() && body.name?.trim() ? body.name.trim() : null;
      await db.update(schema.customers).set({ lastLoginAt: Date.now(), ...(name ? { name } : {}) }).where(eq(schema.customers.id, customer.id));
      if (name) {
        customer = { ...customer, name };
        await syncReviewAuthor(c.env.DB, customer.id, name);
      }
    }
    await createCustomerSession(c, customer.id);
    return c.json({ ok: true, isNew, customer: { id: customer.id, name: customer.name, phone: customer.phone } });
  })

  .post("/logout", async (c) => {
    await endCustomerSession(c);
    return c.json({ ok: true });
  })

  .get("/me", requireCustomer(), async (c) => {
    const me = await getDb(c.env.DB).select().from(schema.customers).where(eq(schema.customers.id, c.get("customer").id)).get();
    if (!me) throw new ApiError(401, "unauthenticated", "يجب تسجيل الدخول");
    const { consentLog: _l, notes: _n, isBlocked: _b, groupId: _g, ...pub } = me;
    const group = me.groupId ? await getDb(c.env.DB).select().from(schema.customerGroups).where(eq(schema.customerGroups.id, me.groupId)).get() : null;
    return c.json({ ...pub, wallet: me.walletHalalas / 100, group: group ? { name: group.name, color: group.color, discountPercent: group.discountPercent } : null });
  })

  .patch("/me", requireCustomer(), async (c) => {
    const b = await parseJson(
      c,
      z.object({
        name: z.string().min(2).max(80).optional(),
        email: z.string().email().max(200).nullable().optional(),
        marketingWhatsapp: z.boolean().optional(),
        marketingSms: z.boolean().optional(),
        marketingEmail: z.boolean().optional(),
      }),
    );
    const db = getDb(c.env.DB);
    const me = (await db.select().from(schema.customers).where(eq(schema.customers.id, c.get("customer").id)).get())!;
    // PDPL: record every consent change
    const log = [...me.consentLog];
    for (const f of ["marketingWhatsapp", "marketingSms", "marketingEmail"] as const) {
      if (b[f] !== undefined && b[f] !== me[f]) log.push({ at: Date.now(), field: f, value: b[f]!, ip: clientIp(c) });
    }
    await db.update(schema.customers).set({ ...b, consentLog: log }).where(eq(schema.customers.id, me.id));
    if (b.name) await syncReviewAuthor(c.env.DB, me.id, b.name);
    return c.json({ ok: true });
  });

