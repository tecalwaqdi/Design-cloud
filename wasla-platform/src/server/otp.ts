import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "./db";
import { otpCode } from "./codes";
import { sendWhatsApp } from "./whatsapp";

const TTL_MS = 5 * 60_000;

function hash(phone: string, code: string) {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return createHmac("sha256", key).update(`${phone}:${code}`).digest("hex");
}

export type OtpResult = { ok: true; demoCode?: string } | { ok: false; error: string };

export async function sendOtp(phone: string, purpose: "customer" | "supplier"): Promise<OtpResult> {
  const recent = await db.otpCode.findFirst({ where: { phone, purpose }, orderBy: { createdAt: "desc" } });
  if (recent && Date.now() - recent.createdAt.getTime() < 45_000) {
    return { ok: false, error: "انتظر قليلًا قبل طلب رمز جديد" };
  }
  const hourCount = await db.otpCode.count({ where: { phone, purpose, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
  if (hourCount >= 5) return { ok: false, error: "تجاوزت عدد المحاولات المسموح، حاول بعد ساعة" };

  const code = otpCode();
  await db.otpCode.create({ data: { phone, purpose, codeHash: hash(phone, code), expiresAt: new Date(Date.now() + TTL_MS) } });
  await sendWhatsApp({ to: phone, recipientType: purpose, template: "otp", vars: { code }, urgent: true });
  return { ok: true, demoCode: process.env.DEMO_MODE === "true" ? code : undefined };
}

export async function verifyOtp(phone: string, purpose: "customer" | "supplier", code: string): Promise<boolean> {
  const row = await db.otpCode.findFirst({
    where: { phone, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.attempts >= 5) return false;
  const a = Buffer.from(row.codeHash, "hex");
  const b = Buffer.from(hash(phone, code.trim()), "hex");
  const ok = a.length === b.length && timingSafeEqual(a, b);
  await db.otpCode.update({
    where: { id: row.id },
    data: ok ? { consumedAt: new Date() } : { attempts: { increment: 1 } },
  });
  return ok;
}
