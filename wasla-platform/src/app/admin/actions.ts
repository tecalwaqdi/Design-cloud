"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminRole, SupplierStatus } from "@prisma/client";
import { db } from "@/server/db";
import { createSession, destroySession } from "@/server/session";
import { requireAdmin, type Permission } from "@/server/auth";
import { audit, requestEvent } from "@/server/audit";
import { nextCode } from "@/server/codes";
import { routeRequest } from "@/server/rfq";
import { createSettlementPayment, recordManualSettlement, refundPayment } from "@/server/payments";
import { resolveDispute, closeSold, closeNotSold } from "@/server/confirm";
import { sendWhatsApp, deliver } from "@/server/whatsapp";
import { getSettings, saveSettings, type PlatformSettings } from "@/server/settings";
import { saveImage } from "@/server/storage";
import { runDueJobs } from "@/server/job-runner";
import { appUrl } from "@/server/links";
import { normalizeSaudiPhone } from "@/lib/phone";
import { money } from "@/lib/format";
import { slugify } from "@/lib/utils";
import { illustrationKeys } from "@/components/illustrations/parts";

export type Result = { ok?: string; error?: string; value?: string };

/* ------------------------------------------------------------------ أدوات */

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const numOrNull = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

async function guard(p: Permission) {
  const a = await requireAdmin(p);
  return { admin: a, actor: { type: "admin" as const, id: a.id, name: a.name } };
}

function fail(e: unknown): Result {
  return { error: e instanceof Error ? e.message : "حدث خطأ غير متوقع" };
}

/* ------------------------------------------------------------------ الدخول */

const attempts = new Map<string, { n: number; until: number }>();

export async function adminLogin(_: unknown, fd: FormData): Promise<Result> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const lock = attempts.get(email);
  if (lock && lock.until > Date.now()) return { error: "محاولات كثيرة، حاول بعد دقائق" };
  const a = await db.admin.findUnique({ where: { email } });
  const ok = a && a.active && (await bcrypt.compare(password, a.passwordHash));
  if (!ok) {
    const n = (lock?.n ?? 0) + 1;
    attempts.set(email, { n, until: n >= 5 ? Date.now() + 10 * 60_000 : 0 });
    return { error: "البريد أو كلمة المرور غير صحيحة" };
  }
  attempts.delete(email);
  await db.admin.update({ where: { id: a.id }, data: { lastLoginAt: new Date() } });
  await createSession("admin", a.id);
  await audit({ type: "admin", id: a.id, name: a.name }, "admin.login", "Admin", a.id);
  redirect("/admin");
}

export async function adminLogout() {
  await destroySession("admin");
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ الموردون */

const supplierSchema = z.object({
  name: z.string().min(2, "اسم المتجر مطلوب").max(120),
  ownerName: z.string().max(120).nullable(),
  phone: z.string().nullable().refine((v) => v !== null, "رقم الجوال غير صحيح"),
  email: z.string().email("البريد غير صحيح").nullable(),
  address: z.string().min(3, "العنوان مطلوب").max(250),
  cityId: z.string().min(1, "اختر المدينة"),
  mapUrl: z.string().url("رابط الخريطة غير صحيح").startsWith("https://", "رابط الخريطة يجب أن يبدأ بـ https://").nullable(),
  vatRegistered: z.boolean(),
  vatNumber: z.string().regex(/^3\d{13}3$/, "الرقم الضريبي 15 رقمًا يبدأ وينتهي بـ 3").nullable(),
  crNumber: z.string().max(20).nullable(),
  workingHours: z.string().max(80).nullable(),
  status: z.enum(["ACTIVE", "SUSPENDED", "INACTIVE"]),
  allMakes: z.boolean(),
  allCategories: z.boolean(),
  cities: z.array(z.string()),
  makes: z.array(z.string()),
  categories: z.array(z.string()),
  creditLimit: z.number().min(0).max(1_000_000).nullable(),
  creditCount: z.number().int().min(0).max(1000).nullable(),
  commissionRate: z.number().min(0).max(50).nullable(),
  notes: z.string().max(1000).nullable(),
});

export async function saveSupplier(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("suppliers");
  const id = str(fd, "id");
  const parsed = supplierSchema.safeParse({
    name: str(fd, "name"),
    ownerName: opt(fd, "ownerName"),
    phone: normalizeSaudiPhone(str(fd, "phone")),
    email: opt(fd, "email"),
    address: str(fd, "address"),
    cityId: str(fd, "cityId"),
    mapUrl: opt(fd, "mapUrl"),
    vatRegistered: bool(fd, "vatRegistered"),
    vatNumber: opt(fd, "vatNumber"),
    crNumber: opt(fd, "crNumber"),
    workingHours: opt(fd, "workingHours"),
    status: str(fd, "status") || "ACTIVE",
    allMakes: bool(fd, "allMakes"),
    allCategories: bool(fd, "allCategories"),
    cities: fd.getAll("cities").map(String),
    makes: fd.getAll("makes").map(String),
    categories: fd.getAll("categories").map(String),
    creditLimit: numOrNull(fd, "creditLimit"),
    creditCount: numOrNull(fd, "creditCount"),
    commissionRate: numOrNull(fd, "commissionRate"),
    notes: opt(fd, "notes"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "تحقق من البيانات" };
  const d = parsed.data;
  if (d.vatRegistered && !d.vatNumber) return { error: "أدخل الرقم الضريبي للمورد المسجل في الضريبة" };
  if (!d.allMakes && d.makes.length === 0) return { error: "اختر ماركة واحدة على الأقل أو فعّل «جميع الماركات»" };
  if (!d.allCategories && d.categories.length === 0) return { error: "اختر قسمًا واحدًا على الأقل أو فعّل «جميع الأقسام»" };
  const phone = d.phone as string;
  const dup = await db.supplier.findFirst({ where: { phone, NOT: id ? { id } : undefined } });
  if (dup) return { error: `رقم الجوال مسجل للمورد ${dup.code}` };

  const base = {
    name: d.name,
    ownerName: d.ownerName,
    phone,
    email: d.email,
    address: d.address,
    cityId: d.cityId,
    mapUrl: d.mapUrl,
    vatRegistered: d.vatRegistered,
    vatNumber: d.vatRegistered ? d.vatNumber : null,
    crNumber: d.crNumber,
    workingHours: d.workingHours,
    status: d.status as SupplierStatus,
    allMakes: d.allMakes,
    allCategories: d.allCategories,
    creditLimit: d.creditLimit,
    creditCount: d.creditCount,
    commissionRate: d.commissionRate,
    notes: d.notes,
  };
  const cityIds = [...new Set(d.cities.filter((c) => c !== d.cityId))];
  const relations = {
    cities: { create: cityIds.map((cityId) => ({ cityId })) },
    makes: { create: d.allMakes ? [] : [...new Set(d.makes)].map((makeId) => ({ makeId })) },
    categories: { create: d.allCategories ? [] : [...new Set(d.categories)].map((categoryId) => ({ categoryId })) },
  };
  let supplierId = id;
  try {
    if (id) {
      await db.$transaction([
        db.supplierCity.deleteMany({ where: { supplierId: id } }),
        db.supplierMake.deleteMany({ where: { supplierId: id } }),
        db.supplierCategory.deleteMany({ where: { supplierId: id } }),
        db.supplier.update({ where: { id }, data: { ...base, ...relations } }),
      ]);
      await audit(actor, "supplier.update", "Supplier", id);
    } else {
      const s = await db.$transaction(async (tx) => tx.supplier.create({ data: { ...base, code: await nextCode("supplier", tx), ...relations } }));
      supplierId = s.id;
      await audit(actor, "supplier.create", "Supplier", s.id, { code: s.code });
    }
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/admin/suppliers");
  if (!id) redirect(`/admin/suppliers/${supplierId}?created=1`);
  revalidatePath(`/admin/suppliers/${id}`);
  return { ok: "تم حفظ بيانات المورد" };
}

export async function setSupplierStatus(id: string, status: SupplierStatus): Promise<Result> {
  const { actor } = await guard("suppliers");
  const s = await db.supplier.update({ where: { id }, data: { status } });
  await audit(actor, "supplier.status", "Supplier", id, { status });
  if (status === "SUSPENDED") await sendWhatsApp({ to: s.phone, recipientType: "supplier", recipientName: s.name, template: "supplier_suspended", vars: { used: "—" }, urgent: true });
  if (status === "ACTIVE") await sendWhatsApp({ to: s.phone, recipientType: "supplier", recipientName: s.name, template: "supplier_reactivated", urgent: true });
  revalidatePath(`/admin/suppliers/${id}`);
  revalidatePath("/admin/suppliers");
  return { ok: "تم تحديث الحالة" };
}

export async function sendDuesLink(id: string): Promise<Result> {
  const { actor } = await guard("finance");
  try {
    const s = await db.supplier.findUniqueOrThrow({ where: { id } });
    const r = await createSettlementPayment(id);
    if (r.covered) return { ok: "رصيد المورد غطّى المستحقات بالكامل" };
    await sendWhatsApp({
      to: s.phone,
      recipientType: "supplier",
      recipientName: s.name,
      template: "supplier_dues",
      vars: { amount: money(r.payment.amount) },
      link: appUrl(r.checkoutUrl),
      urgent: true,
    });
    await audit(actor, "supplier.dues_link", "Supplier", id, { payment: r.payment.reference });
    revalidatePath(`/admin/suppliers/${id}`);
    return { ok: `أُرسل رابط سداد ${money(r.payment.amount)}` };
  } catch (e) {
    return fail(e);
  }
}

export async function manualSettlement(id: string): Promise<Result> {
  const { admin } = await guard("finance");
  try {
    await recordManualSettlement(admin.id, admin.name, id);
    revalidatePath(`/admin/suppliers/${id}`);
    revalidatePath("/admin/commissions");
    return { ok: "تم تسجيل السداد اليدوي" };
  } catch (e) {
    return fail(e);
  }
}

/* ------------------------------------------------------------------ الطلبات */

export async function rerouteRequest(id: string): Promise<Result> {
  const { actor } = await guard("requests");
  const r = await db.request.findUnique({ where: { id } });
  if (!r || !["OPEN", "HAS_OFFERS"].includes(r.status)) return { error: "لا يمكن توجيه الطلب في حالته الحالية" };
  const s = await getSettings();
  const n = await routeRequest(r, s.routing.extraWave, s);
  await audit(actor, "request.reroute", "Request", id, { suppliers: n });
  revalidatePath(`/admin/requests/${r.code}`);
  return n ? { ok: `تم التوجيه إلى ${n} موردين إضافيين` } : { error: "لا يوجد موردون مطابقون إضافيون" };
}

export async function extendRequest(id: string, hours: number): Promise<Result> {
  const { actor } = await guard("requests");
  const r = await db.request.findUnique({ where: { id } });
  if (!r || !["OPEN", "HAS_OFFERS"].includes(r.status)) return { error: "لا يمكن تمديد الطلب في حالته الحالية" };
  const h = Math.min(168, Math.max(1, Math.round(hours)));
  const expiresAt = new Date(Math.max(r.expiresAt.getTime(), Date.now()) + h * 3600_000);
  await db.$transaction([
    db.request.update({ where: { id }, data: { expiresAt } }),
    db.requestRouting.updateMany({ where: { requestId: id, status: { in: ["NOTIFIED", "VIEWED", "OFFERED"] } }, data: { tokenExpiresAt: expiresAt } }),
    db.job.updateMany({ where: { dedupeKey: `expire:${id}`, status: "PENDING" }, data: { runAt: expiresAt } }),
  ]);
  await requestEvent(id, "extended", `مُددت مهلة الطلب ${h} ساعة`, actor.name);
  await audit(actor, "request.extend", "Request", id, { hours: h });
  revalidatePath(`/admin/requests/${r.code}`);
  return { ok: "تم تمديد المهلة" };
}

export async function cancelRequestAdmin(id: string, reason: string): Promise<Result> {
  const { actor } = await guard("requests");
  const r = await db.request.findUnique({ where: { id } });
  if (!r || !["OPEN", "HAS_OFFERS"].includes(r.status)) return { error: "لا يمكن إلغاء الطلب في حالته الحالية" };
  await db.$transaction([
    db.request.update({ where: { id }, data: { status: "CANCELLED", closedAt: new Date() } }),
    db.offer.updateMany({ where: { requestId: id, status: "SUBMITTED" }, data: { status: "EXPIRED" } }),
    db.requestRouting.updateMany({ where: { requestId: id, status: { in: ["NOTIFIED", "VIEWED"] } }, data: { status: "EXPIRED" } }),
  ]);
  await requestEvent(id, "cancelled", `ألغت الإدارة الطلب${reason ? `: ${reason}` : ""}`, actor.name);
  await audit(actor, "request.cancel", "Request", id, { reason });
  revalidatePath(`/admin/requests/${r.code}`);
  return { ok: "تم إلغاء الطلب" };
}

export async function closeRequestAdmin(id: string, sold: boolean): Promise<Result> {
  const { actor } = await guard("requests");
  const r = await db.request.findUnique({ where: { id } });
  if (!r || r.status !== "REVEALED") return { error: "الإغلاق اليدوي متاح للطلبات المكشوفة فقط" };
  try {
    if (sold) await closeSold(id, "أُغلق يدويًا من الإدارة: تم البيع", actor.name);
    else await closeNotSold(id, "أُغلق يدويًا من الإدارة: لم يتم البيع", actor.name);
    await audit(actor, "request.close_manual", "Request", id, { sold });
    revalidatePath(`/admin/requests/${r.code}`);
    return { ok: "تم إغلاق الطلب" };
  } catch (e) {
    return fail(e);
  }
}

/* ------------------------------------------------------------------ العملاء */

export async function revealCustomerPhone(id: string): Promise<Result> {
  const { actor } = await guard("revealPhone");
  const c = await db.customer.findUnique({ where: { id } });
  if (!c) return { error: "العميل غير موجود" };
  await audit(actor, "customer.reveal_phone", "Customer", id);
  return { ok: "تم", value: c.phone };
}

export async function toggleCustomerBlock(id: string): Promise<Result> {
  const { actor } = await guard("customers");
  const c = await db.customer.findUniqueOrThrow({ where: { id } });
  await db.customer.update({ where: { id }, data: { blocked: !c.blocked } });
  await audit(actor, c.blocked ? "customer.unblock" : "customer.block", "Customer", id);
  revalidatePath("/admin/customers");
  return { ok: c.blocked ? "تم رفع الحظر" : "تم حظر العميل" };
}

/* ------------------------------------------------------------------ المالية والنزاعات */

export async function refundPaymentAction(id: string, reason: string): Promise<Result> {
  const { admin } = await guard("finance");
  if (reason.trim().length < 3) return { error: "اكتب سبب الاسترداد" };
  try {
    await refundPayment(admin.id, admin.name, id, reason.trim());
    revalidatePath("/admin/payments");
    return { ok: "تم تسجيل الاسترداد" };
  } catch (e) {
    return fail(e);
  }
}

export async function resolveDisputeAction(id: string, sold: boolean, resolution: string): Promise<Result> {
  const { admin } = await guard("disputes");
  if (resolution.trim().length < 3) return { error: "اكتب قرار الحسم" };
  try {
    await resolveDispute(admin.id, admin.name, id, sold, resolution.trim());
    revalidatePath("/admin/disputes");
    return { ok: "تم حسم النزاع" };
  } catch (e) {
    return fail(e);
  }
}

/* ------------------------------------------------------------------ الكتالوج */

function parseList(v: string) {
  return [...new Set(v.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 30);
}

export async function savePart(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("catalog");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const nameEn = str(fd, "nameEn");
  const categoryId = str(fd, "categoryId");
  const illustration = str(fd, "illustration");
  if (name.length < 2) return { error: "اسم القطعة مطلوب" };
  if (!nameEn) return { error: "الاسم بالإنجليزية مطلوب" };
  if (!categoryId) return { error: "اختر القسم" };
  if (!illustrationKeys.includes(illustration)) return { error: "اختر رسمًا توضيحيًا" };
  let slug = slugify(str(fd, "slug") || nameEn);
  if (!slug) return { error: "المعرّف (slug) غير صالح" };
  const clash = await db.part.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  let imageUrl: string | null | undefined = undefined;
  const file = fd.get("image");
  try {
    if (file instanceof File && file.size > 0) imageUrl = await saveImage(file, "parts");
  } catch (e) {
    return fail(e);
  }
  if (bool(fd, "removeImage")) imageUrl = null;
  const data = {
    name,
    nameEn,
    slug,
    categoryId,
    illustration,
    synonyms: parseList(str(fd, "synonyms")),
    description: opt(fd, "description"),
    position: opt(fd, "position"),
    popular: bool(fd, "popular"),
    active: bool(fd, "active"),
    sortOrder: Number(str(fd, "sortOrder")) || 0,
    ...(imageUrl !== undefined ? { imageUrl } : {}),
  };
  if (id) {
    await db.part.update({ where: { id }, data });
    await audit(actor, "part.update", "Part", id);
  } else {
    const p = await db.part.create({ data });
    await audit(actor, "part.create", "Part", p.id);
    revalidatePath("/admin/catalog/parts");
    redirect(`/admin/catalog/parts/${p.id}?saved=1`);
  }
  revalidatePath("/admin/catalog/parts");
  revalidatePath("/parts");
  return { ok: "تم حفظ القطعة" };
}

export async function deletePart(id: string): Promise<Result> {
  const { actor } = await guard("catalog");
  const used = await db.requestItem.count({ where: { partId: id } });
  if (used > 0) {
    await db.part.update({ where: { id }, data: { active: false } });
    await audit(actor, "part.deactivate", "Part", id);
    revalidatePath("/admin/catalog/parts");
    return { ok: "القطعة مستخدمة في طلبات سابقة — تم إيقافها بدل الحذف" };
  }
  await db.part.delete({ where: { id } });
  await audit(actor, "part.delete", "Part", id);
  revalidatePath("/admin/catalog/parts");
  redirect("/admin/catalog/parts");
}

export async function saveCategory(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("catalog");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const nameEn = str(fd, "nameEn");
  const illustration = str(fd, "illustration");
  if (!name || !nameEn) return { error: "الاسم بالعربية والإنجليزية مطلوب" };
  if (!illustrationKeys.includes(illustration)) return { error: "اختر رسمًا توضيحيًا" };
  const slug = slugify(str(fd, "slug") || nameEn);
  const clash = await db.category.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: "المعرّف مستخدم لقسم آخر" };
  const data = { name, nameEn, slug, illustration, description: opt(fd, "description"), sortOrder: Number(str(fd, "sortOrder")) || 0, active: bool(fd, "active") };
  if (id) await db.category.update({ where: { id }, data });
  else await db.category.create({ data });
  await audit(actor, id ? "category.update" : "category.create", "Category", id || slug);
  revalidatePath("/admin/catalog/categories");
  return { ok: "تم حفظ القسم" };
}

export async function saveMake(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("catalog");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const nameEn = str(fd, "nameEn");
  if (!name || !nameEn) return { error: "الاسم بالعربية والإنجليزية مطلوب" };
  const slug = slugify(nameEn);
  const clash = await db.make.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: "الماركة موجودة مسبقًا" };
  const data = { name, nameEn, slug, country: opt(fd, "country"), active: bool(fd, "active"), sortOrder: Number(str(fd, "sortOrder")) || 0 };
  if (id) await db.make.update({ where: { id }, data });
  else await db.make.create({ data });
  await audit(actor, id ? "make.update" : "make.create", "Make", id || slug);
  revalidatePath("/admin/catalog/vehicles");
  return { ok: "تم حفظ الماركة" };
}

export async function saveModel(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("catalog");
  const id = str(fd, "id");
  const makeId = str(fd, "makeId");
  const name = str(fd, "name");
  const nameEn = str(fd, "nameEn");
  const yearFrom = Number(str(fd, "yearFrom"));
  const yearTo = Number(str(fd, "yearTo"));
  const maxYear = new Date().getFullYear() + 1;
  if (!makeId || !name || !nameEn) return { error: "الماركة والاسم مطلوبة" };
  if (!(yearFrom >= 1970 && yearTo <= maxYear && yearFrom <= yearTo)) return { error: `سنوات غير صحيحة (1970 – ${maxYear})` };
  const slug = slugify(nameEn);
  const clash = await db.carModel.findFirst({ where: { makeId, slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: "الموديل موجود مسبقًا لهذه الماركة" };
  const data = { makeId, name, nameEn, slug, yearFrom, yearTo, engines: parseList(str(fd, "engines")), active: bool(fd, "active") };
  if (id) await db.carModel.update({ where: { id }, data });
  else await db.carModel.create({ data });
  await audit(actor, id ? "model.update" : "model.create", "CarModel", id || slug);
  revalidatePath("/admin/catalog/vehicles");
  return { ok: "تم حفظ الموديل" };
}

export async function saveCity(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("catalog");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const nameEn = str(fd, "nameEn");
  if (!name || !nameEn) return { error: "الاسم بالعربية والإنجليزية مطلوب" };
  const slug = slugify(nameEn);
  const clash = await db.city.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: "المدينة موجودة مسبقًا" };
  const data = { name, nameEn, slug, active: bool(fd, "active"), sortOrder: Number(str(fd, "sortOrder")) || 0 };
  if (id) await db.city.update({ where: { id }, data });
  else await db.city.create({ data });
  await audit(actor, id ? "city.update" : "city.create", "City", id || slug);
  revalidatePath("/admin/catalog/cities");
  return { ok: "تم حفظ المدينة" };
}

/* ------------------------------------------------------------------ المحتوى */

export async function saveBanner(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("content");
  const id = str(fd, "id");
  const title = str(fd, "title");
  const illustration = str(fd, "illustration");
  const ctaHref = opt(fd, "ctaHref");
  if (title.length < 3) return { error: "العنوان مطلوب" };
  if (!illustrationKeys.includes(illustration)) return { error: "اختر رسمًا توضيحيًا" };
  if (ctaHref && !(ctaHref.startsWith("/") && !ctaHref.startsWith("//"))) return { error: "رابط الزر يجب أن يكون مسارًا داخليًا يبدأ بـ /" };
  const theme = ["navy", "gold", "dark"].includes(str(fd, "theme")) ? str(fd, "theme") : "navy";
  const data = { title, eyebrow: opt(fd, "eyebrow"), subtitle: opt(fd, "subtitle"), ctaLabel: opt(fd, "ctaLabel"), ctaHref, illustration, theme, active: bool(fd, "active"), sortOrder: Number(str(fd, "sortOrder")) || 0 };
  if (id) await db.banner.update({ where: { id }, data });
  else await db.banner.create({ data });
  await audit(actor, id ? "banner.update" : "banner.create", "Banner", id || null);
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: "تم حفظ البانر" };
}

export async function deleteBanner(id: string): Promise<Result> {
  const { actor } = await guard("content");
  await db.banner.delete({ where: { id } });
  await audit(actor, "banner.delete", "Banner", id);
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: "تم الحذف" };
}

/* ------------------------------------------------------------------ الرسائل والمهام */

export async function retryMessage(id: string): Promise<Result> {
  const { actor } = await guard("messages");
  const m = await db.message.findUnique({ where: { id } });
  if (!m || !["FAILED", "SKIPPED"].includes(m.status)) return { error: "لا يمكن إعادة إرسال هذه الرسالة" };
  await db.message.update({ where: { id }, data: { status: "QUEUED", error: null } });
  await deliver(id);
  await audit(actor, "message.retry", "Message", id);
  revalidatePath("/admin/messages");
  return { ok: "أُعيدت المحاولة" };
}

export async function runJobsNow(): Promise<Result> {
  const { actor } = await guard("settings");
  const r = await runDueJobs(200);
  await audit(actor, "jobs.run", "Job", null, r);
  return { ok: `نُفذت ${r.processed} مهمة` };
}

/* ------------------------------------------------------------------ الإعدادات */

export async function saveSettingsAction(_: unknown, fd: FormData): Promise<Result> {
  const { actor } = await guard("settings");
  const n = (k: string, min: number, max: number, int = false) => {
    const v = Number(str(fd, k));
    if (!Number.isFinite(v) || v < min || v > max || (int && !Number.isInteger(v))) throw new Error(`قيمة غير صحيحة في الحقل: ${k}`);
    return v;
  };
  try {
    const cur = await getSettings();
    const next: PlatformSettings = {
      ...cur,
      platformName: str(fd, "platformName") || cur.platformName,
      supportPhone: str(fd, "supportPhone") || cur.supportPhone,
      supportEmail: str(fd, "supportEmail") || cur.supportEmail,
      vatPercent: n("vatPercent", 0, 30),
      openingFee: {
        mode: str(fd, "openingFee.mode") === "percent" ? "percent" : "fixed",
        fixed: n("openingFee.fixed", 0, 1000),
        percent: n("openingFee.percent", 0, 50),
        min: n("openingFee.min", 0, 1000),
        max: n("openingFee.max", 0, 10000),
      },
      commission: {
        mode: str(fd, "commission.mode") === "fixed" ? "fixed" : "percent",
        fixed: n("commission.fixed", 0, 10000),
        percent: n("commission.percent", 0, 50),
      },
      credit: { amount: n("credit.amount", 0, 1_000_000), count: n("credit.count", 0, 1000, true), warnPercent: n("credit.warnPercent", 10, 99, true) },
      routing: { maxSuppliers: n("routing.maxSuppliers", 1, 50, true), extraWave: n("routing.extraWave", 0, 50, true) },
      timing: {
        requestExpiryHours: n("timing.requestExpiryHours", 1, 720, true),
        supplierReminderHours: n("timing.supplierReminderHours", 1, 72, true),
        noOffersCheckHours: n("timing.noOffersCheckHours", 1, 72, true),
        offerValidityHours: n("timing.offerValidityHours", 2, 168, true),
        paymentWindowMinutes: n("timing.paymentWindowMinutes", 5, 240, true),
        confirmAfterHours: n("timing.confirmAfterHours", 1, 336, true),
        noReplyDefaultDays: n("timing.noReplyDefaultDays", 1, 60, true),
      },
      messaging: { quietStart: n("messaging.quietStart", 0, 23, true), quietEnd: n("messaging.quietEnd", 0, 23, true), maxPerDay: n("messaging.maxPerDay", 1, 100, true) },
    };
    if (next.openingFee.min > next.openingFee.max) return { error: "الحد الأدنى لرسوم الفتح أكبر من الحد الأعلى" };
    await saveSettings(next);
    await audit(actor, "settings.update", "Setting", "platform", next as unknown as object);
    revalidatePath("/admin/settings");
    return { ok: "تم حفظ الإعدادات" };
  } catch (e) {
    return fail(e);
  }
}

/* ------------------------------------------------------------------ المستخدمون */

const roles: AdminRole[] = ["SUPER_ADMIN", "OPERATIONS", "FINANCE", "SUPPORT", "CONTENT", "ANALYST"];

export async function saveAdminUser(_: unknown, fd: FormData): Promise<Result> {
  const { admin, actor } = await guard("users");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const role = str(fd, "role") as AdminRole;
  const password = String(fd.get("password") ?? "");
  if (name.length < 2) return { error: "الاسم مطلوب" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "البريد غير صحيح" };
  if (!roles.includes(role)) return { error: "اختر الدور" };
  if ((!id || password) && (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password))) return { error: "كلمة المرور 10 أحرف على الأقل وتحتوي حروفًا وأرقامًا" };
  if (id === admin.id && role !== "SUPER_ADMIN") return { error: "لا يمكنك تغيير دورك بنفسك" };
  const clash = await db.admin.findFirst({ where: { email, NOT: id ? { id } : undefined } });
  if (clash) return { error: "البريد مستخدم" };
  const data = { name, email, role, ...(password ? { passwordHash: await bcrypt.hash(password, 11) } : {}) };
  if (id) await db.admin.update({ where: { id }, data });
  else await db.admin.create({ data: { ...data, passwordHash: data.passwordHash! } });
  await audit(actor, id ? "admin.update" : "admin.create", "Admin", id || email, { role });
  revalidatePath("/admin/users");
  return { ok: "تم الحفظ" };
}

export async function toggleAdminUser(id: string): Promise<Result> {
  const { admin, actor } = await guard("users");
  if (id === admin.id) return { error: "لا يمكنك إيقاف حسابك" };
  const a = await db.admin.findUniqueOrThrow({ where: { id } });
  await db.admin.update({ where: { id }, data: { active: !a.active } });
  await audit(actor, a.active ? "admin.deactivate" : "admin.activate", "Admin", id);
  revalidatePath("/admin/users");
  return { ok: a.active ? "تم إيقاف الحساب" : "تم تفعيل الحساب" };
}
