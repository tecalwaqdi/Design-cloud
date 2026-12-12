"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { sendOtp, verifyOtp } from "@/server/otp";
import { createSession, destroySession } from "@/server/session";
import { getCustomer } from "@/server/auth";
import { createRequest, cancelRequestByCustomer } from "@/server/rfq";
import { selectOfferAndCreatePayment } from "@/server/payments";
import { recordAnswer, rateRequest } from "@/server/confirm";
import { saveImage } from "@/server/storage";
import { normalizeSaudiPhone } from "@/lib/phone";

export type ActionResult = { ok?: string; error?: string; demoCode?: string };

export async function sendCustomerOtp(phoneRaw: string): Promise<ActionResult> {
  const phone = normalizeSaudiPhone(phoneRaw);
  if (!phone) return { error: "أدخل رقم جوال سعودي صحيح يبدأ بـ 05" };
  const c = await db.customer.findUnique({ where: { phone } });
  if (c?.blocked) return { error: "تعذر إرسال الرمز لهذا الرقم، تواصل مع الدعم" };
  const r = await sendOtp(phone, "customer");
  return r.ok ? { ok: "أرسلنا رمز التحقق على واتساب", demoCode: r.demoCode } : { error: r.error };
}

export async function verifyCustomerOtp(phoneRaw: string, code: string, name?: string): Promise<ActionResult> {
  const phone = normalizeSaudiPhone(phoneRaw);
  if (!phone || !/^\d{6}$/.test(code.trim())) return { error: "الرمز غير صحيح" };
  const ok = await verifyOtp(phone, "customer", code);
  if (!ok) return { error: "الرمز غير صحيح أو منتهي، اطلب رمزًا جديدًا" };
  const cleanName = name?.trim().slice(0, 60) || undefined;
  const customer = await db.customer.upsert({
    where: { phone },
    create: { phone, name: cleanName, lastLoginAt: new Date() },
    update: { lastLoginAt: new Date(), ...(cleanName ? { name: cleanName } : {}) },
  });
  if (customer.blocked) return { error: "الحساب موقوف، تواصل مع الدعم" };
  await createSession("customer", customer.id);
  return { ok: "تم التحقق" };
}

export async function logoutCustomer() {
  await destroySession("customer");
  redirect("/");
}

const itemSchema = z.object({
  partId: z.string().max(40).nullable().optional(),
  name: z.string().trim().min(2, "اسم القطعة قصير").max(80),
  quantity: z.number().int().min(1).max(20),
  partNumber: z.string().trim().max(40).optional().nullable(),
  note: z.string().trim().max(200).optional().nullable(),
});

const requestSchema = z.object({
  cityId: z.string().min(1, "اختر المدينة"),
  makeId: z.string().min(1, "اختر الشركة المصنعة"),
  modelId: z.string().min(1, "اختر الموديل"),
  year: z.number().int().min(1980).max(2030),
  engine: z.string().max(40).optional().nullable(),
  vin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === "" || /^[A-HJ-NPR-Z0-9]{17}$/.test(v), "رقم الهيكل يجب أن يكون 17 خانة")
    .optional()
    .nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z.array(itemSchema).min(1, "أضف قطعة واحدة على الأقل").max(10, "الحد الأقصى 10 أصناف في الطلب"),
  agree: z.literal(true, { errorMap: () => ({ message: "يجب الموافقة على الشروط" }) }),
});

export async function submitRequest(formData: FormData): Promise<ActionResult & { code?: string }> {
  const customer = await getCustomer();
  if (!customer) return { error: "يرجى التحقق من رقم الجوال أولًا" };
  let payload: unknown;
  try {
    payload = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { error: "بيانات غير صالحة" };
  }
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "تحقق من البيانات" };
  const open = await db.request.count({ where: { customerId: customer.id, status: { in: ["OPEN", "HAS_OFFERS", "OFFER_SELECTED"] } } });
  if (open >= 5) return { error: "لديك 5 طلبات مفتوحة، أكمل أو ألغِ أحدها أولًا" };

  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 3);
  const imageUrls: string[] = [];
  try {
    for (const f of files) imageUrls.push(await saveImage(f, "requests"));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر رفع الصور" };
  }
  try {
    const d = parsed.data;
    const r = await createRequest(customer.id, {
      ...d,
      vin: d.vin || null,
      imageUrls,
      items: d.items.map((i) => ({ ...i, partId: i.partId && !i.partId.startsWith("custom-") ? i.partId : null })),
    });
    if (!customer.cityId) await db.customer.update({ where: { id: customer.id }, data: { cityId: d.cityId } });
    return { ok: "تم إرسال طلبك", code: r.code };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر إنشاء الطلب" };
  }
}

async function ownedRequest(code: string) {
  const customer = await getCustomer();
  if (!customer) throw new Error("انتهت الجلسة، سجل الدخول مجددًا");
  const r = await db.request.findFirst({ where: { code, customerId: customer.id } });
  if (!r) throw new Error("الطلب غير موجود");
  return { customer, r };
}

export async function chooseOffer(code: string, offerId: string): Promise<ActionResult & { url?: string }> {
  try {
    const { customer, r } = await ownedRequest(code);
    const { checkoutUrl } = await selectOfferAndCreatePayment(customer.id, r.id, offerId);
    return { url: checkoutUrl };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر اختيار العرض" };
  }
}

export async function answerPurchase(code: string, answer: "YES" | "NO"): Promise<ActionResult> {
  try {
    const { r } = await ownedRequest(code);
    await recordAnswer(r.id, "customer", answer);
    return { ok: "شكرًا، تم تسجيل إجابتك" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر حفظ الإجابة" };
  }
}

export async function submitRating(code: string, rating: number, comment: string): Promise<ActionResult> {
  try {
    const { customer, r } = await ownedRequest(code);
    await rateRequest(customer.id, r.id, rating, comment);
    return { ok: "شكرًا لتقييمك" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر حفظ التقييم" };
  }
}

export async function cancelMyRequest(code: string): Promise<ActionResult> {
  try {
    const { customer, r } = await ownedRequest(code);
    await cancelRequestByCustomer(customer.id, r.id);
    return { ok: "تم إلغاء الطلب" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "تعذر الإلغاء" };
  }
}
