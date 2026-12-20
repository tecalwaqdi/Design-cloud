import { and, eq, gt, isNull } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { hmacHex } from "../lib/crypto";
import { getDb, schema } from "../lib/db";
import { getSetting, putSetting } from "../lib/settings";
import { DEFAULT_WA, getWaConfig, sendText, verifyWebhookSignature, whatsappSettingsSchema } from "../lib/whatsapp";

type WaMessage = { id: string; from: string; timestamp?: string; type: string; text?: { body: string } };
type WaValue = { messages?: WaMessage[]; contacts?: { wa_id: string; profile?: { name?: string } }[] };

export const webhooks = new Hono<AppEnv>()
  /** Meta webhook verification handshake. */
  .get("/whatsapp", async (c) => {
    const s = await getSetting(c.env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
    const q = c.req.query();
    if (q["hub.mode"] === "subscribe" && s.verifyToken && q["hub.verify_token"] === s.verifyToken) {
      await putSetting(c.env.DB, "whatsapp", { ...s, webhookVerifiedAt: Date.now() });
      return c.text(q["hub.challenge"] ?? "");
    }
    return c.text("forbidden", 403);
  })

  /** Incoming messages. Signed by Meta with the App Secret (X-Hub-Signature-256). */
  .post("/whatsapp", async (c) => {
    const raw = await c.req.text();
    if (!(await verifyWebhookSignature(c.env, raw, c.req.header("x-hub-signature-256")))) return c.text("bad signature", 401);
    let payload: { entry?: { changes?: { value?: WaValue }[] }[] };
    try {
      payload = JSON.parse(raw);
    } catch {
      return c.text("bad json", 400);
    }
    const db = getDb(c.env.DB);
    const cfg = await getWaConfig(c.env);
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const v = change.value ?? {};
        for (const m of v.messages ?? []) {
          const phone = `+${m.from.replace(/\D/g, "")}`;
          const text = m.type === "text" ? (m.text?.body ?? "") : "";
          // Idempotency: Meta retries deliveries.
          const fresh = await c.env.DB.prepare("INSERT OR IGNORE INTO wa_inbound (id, from_phone, body, created_at) VALUES (?, ?, ?, ?)").bind(m.id, phone, text.slice(0, 2000), Date.now()).run();
          if (!fresh.meta.changes) continue;
          // Every inbound message opens/extends the free 24h service window.
          const name = v.contacts?.find((x) => x.wa_id === m.from)?.profile?.name ?? null;
          const at = m.timestamp ? Number(m.timestamp) * 1000 : Date.now();
          await c.env.DB.prepare("INSERT INTO wa_contacts (phone, name, last_inbound_at) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET last_inbound_at = max(last_inbound_at, excluded.last_inbound_at), name = coalesce(excluded.name, name)").bind(phone, name, at).run();

          const code = text.match(/(?:^|\D)(\d{6})(?:\D|$)/)?.[1];
          let handled = "ignored";
          if (code) {
            const hash = await hmacHex(c.env.DATA_KEY, `wa:${code}`);
            const ch = await db
              .select()
              .from(schema.otpChallenges)
              .where(and(eq(schema.otpChallenges.codeHash, hash), eq(schema.otpChallenges.channel, "wa_inbound"), isNull(schema.otpChallenges.consumedAt), isNull(schema.otpChallenges.verifiedPhone), gt(schema.otpChallenges.expiresAt, Date.now())))
              .get();
            const ok = ch
              ? await c.env.DB.prepare("UPDATE otp_challenges SET verified_phone=?, verified_at=?, phone=? WHERE id=? AND verified_phone IS NULL RETURNING id").bind(phone, Date.now(), phone, ch.id).first()
              : null;
            handled = ok ? "login" : "unknown_code";
            if (cfg) {
              const reply = ok
                ? "✅ تم التحقق من رقمك.\nارجع لصفحة المتجر وسيتم تسجيل دخولك تلقائيًا.\n\nإذا لم تطلب الدخول بنفسك، تجاهل هذه الرسالة ولا ترسل رموزًا لأي شخص."
                : "الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزًا جديدًا من صفحة تسجيل الدخول في المتجر.";
              const r = await sendText(cfg, phone, reply); // inside the window → free
              await db.insert(schema.messageLog).values({ id: crypto.randomUUID(), channel: "whatsapp", provider: "wa_service", to: phone, purpose: ok ? "login_confirm" : "login_bad_code", status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
            }
          }
          await c.env.DB.prepare("UPDATE wa_inbound SET handled=? WHERE id=?").bind(handled, m.id).run();
        }
      }
    }
    return c.json({ ok: true });
  });
