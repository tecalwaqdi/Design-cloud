"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { sendOtp, verifyOtp } from "@/server/otp";
import { createSession, destroySession } from "@/server/session";
import { getSupplier } from "@/server/auth";
import { submitOffer, declineRouting } from "@/server/offers";
import { recordAnswer } from "@/server/confirm";
import { createSettlementPayment } from "@/server/payments";
import { audit } from "@/server/audit";
import { normalizeSaudiPhone } from "@/lib/phone";

type Result = { ok?: string; error?: string; demoCode?: string; url?: string };

export async function sendSupplierOtp(phoneRaw: string): Promise<Result> {
  const phone = normalizeSaudiPhone(phoneRaw);
  if (!phone) return { error: "أدخل رقم جوال صحيح" };
  const s = await db.supplier.findUnique({ where: { phone } });
  if (!s || s.status === "INACTIVE") return { error: "هذا الرقم غير مسجل كمورد. إضافة الموردين تتم عبر إدارة المنصة." };
  const r = await sendOtp(phone, "supplier");
  return r.ok ? { ok: "أُرسل الرمز", demoCode: r.demoCode } : { error: r.error };
}

export async function verifySupplierOtp(phoneRaw: string, code: string): Promise<Result> {
  const phone = normalizeSaudiPhone(phoneRaw);
  if (!phone) return { error: "رقم غير صحيح" };
  const s = await db.supplier.findUnique({ where: { phone } });
  if (!s || s.status === "INACTIVE") return { error: "الحساب غير متاح" };
  if (!(await verifyOtp(phone, "supplier", code))) return { error: "الرمز غير صحيح أو منتهي" };
  await db.supplier.update({ where: { id: s.id }, data: { lastLoginAt: new Date() } });
  await createSession("supplier", s.id);
  return { ok: "تم" };
}

export async function logoutSupplier() {
  await destroySession("supplier");
  redirect("/supplier/login");
}

const offerSchema = z.object({
  items: z
    .array(
      z.object({
        requestItemId: z.string().min(1),
        available: z.boolean(),
        condition: z.enum(["ORIGINAL", "AFTERMARKET", "USED"]),
        quantity: z.number().int().min(0).max(20),
        unitPrice: z.number().min(0).max(1_000_000),
        note: z.string().max(200).optional().nullable(),
      }),
    )
    .min(1),
  deliveryAvailable: z.boolean(),
  deliveryFee: z.number().min(0).max(10_000),
  deliveryDays: z.number().int().min(0).max(30).optional().nullable(),
  preparationHours: z.number().int().min(0).max(240).optional().nullable(),
  warrantyMonths: z.number().int().min(0).max(60),
  validityHours: z.number().int().min(2).max(168),
  notes: z.string().max(300).optional().nullable(),
});

async function routingFor(ref: { token?: string; routingId?: string }) {
  if (ref.token) {
    const r = await db.requestRouting.findUnique({ where: { token: ref.token } });
    if (!r) throw new Error("الرابط غير صالح");
    return r;
  }
  const s = await getSupplier();
  if (!s) throw new Error("انتهت الجلسة، سجل الدخول مجددًا");
  const r = await db.requestRouting.findFirst({ where: { id: ref.routingId, supplierId: s.id } });
  if (!r) throw new Error("الطلب غير موجود");
  return r;
}

export async function saveOffer(ref: { token?: string; routingId?: string }, input: unknown): Promise<Result> {
  const parsed = offerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "تحقق من البيانات" };
  try {
    const r = await routingFor(ref);
    const offer = await submitOffer(r.id, parsed.data);
    revalidatePath("/supplier");
    return { ok: `تم إرسال العرض ${offer.code}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر حفظ العرض" };
  }
}

export async function declineRequest(ref: { token?: string; routingId?: string }, reason: string): Promise<Result> {
  try {
    const r = await routingFor(ref);
    await declineRouting(r.id, reason);
    revalidatePath("/supplier");
    return { ok: "تم تسجيل الاعتذار، شكرًا لك" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر التنفيذ" };
  }
}

export async function answerSale(requestId: string, answer: "YES" | "NO"): Promise<Result> {
  const s = await getSupplier();
  if (!s) return { error: "انتهت الجلسة" };
  const r = await db.request.findFirst({ where: { id: requestId, selectedOffer: { supplierId: s.id } } });
  if (!r) return { error: "الطلب غير موجود" };
  try {
    await recordAnswer(r.id, "supplier", answer);
    revalidatePath("/supplier/deals");
    return { ok: "تم تسجيل إجابتك" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر الحفظ" };
  }
}

export async function payDues(): Promise<Result> {
  const s = await getSupplier();
  if (!s) return { error: "انتهت الجلسة" };
  try {
    const r = await createSettlementPayment(s.id);
    if (r.covered) {
      revalidatePath("/supplier/dues");
      return { ok: "تمت تسوية المستحقات من رصيدك" };
    }
    return { url: r.checkoutUrl };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر إنشاء رابط السداد" };
  }
}

const profileSchema = z.object({
  workingHours: z.string().trim().max(80),
  mapUrl: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "رابط الخريطة يجب أن يبدأ بـ https://"),
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "البريد غير صحيح"),
});

export async function updateSupplierProfile(_: unknown, fd: FormData): Promise<Result> {
  const s = await getSupplier();
  if (!s) return { error: "انتهت الجلسة" };
  const parsed = profileSchema.safeParse({ workingHours: fd.get("workingHours") ?? "", mapUrl: fd.get("mapUrl") ?? "", email: fd.get("email") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await db.supplier.update({
    where: { id: s.id },
    data: { workingHours: parsed.data.workingHours || null, mapUrl: parsed.data.mapUrl || null, email: parsed.data.email || null },
  });
  await audit({ type: "supplier", id: s.id, name: s.name }, "supplier.profile_update", "Supplier", s.id);
  revalidatePath("/supplier/profile");
  return { ok: "تم حفظ البيانات" };
}
