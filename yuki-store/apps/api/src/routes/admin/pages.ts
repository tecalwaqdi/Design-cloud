import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { slugSchema, slugify } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, isUniqueError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";

const pageInput = z.object({
  title: z.string().min(1).max(160),
  slug: slugSchema.optional(),
  content: z.string().max(100_000).default(""),
  status: z.enum(["draft", "published"]).default("draft"),
  showInFooter: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  seoTitle: z.string().max(120).default(""),
  seoDescription: z.string().max(320).default(""),
});

/** Starter outlines for pages required by the Saudi e-commerce law. Created as drafts: the merchant must review before publishing. */
const STARTERS = [
  { slug: "about", title: "من نحن", content: "## من نحن\n\n[اكتب نبذة عن المتجر ونشاطه]\n\n## وثيقة العمل\n\n[رقم السجل التجاري أو وثيقة العمل الحر]\n\n## تواصل معنا\n\n[رقم الواتساب والبريد]" },
  { slug: "privacy", title: "سياسة الخصوصية والاستخدام", content: "## البيانات التي نجمعها\n\nرقم الجوال (إلزامي للتحقق وإتمام الطلب)، والاسم والبريد (اختياري)، وبيانات الطلبات.\n\n## كيف نستخدمها\n\nلتنفيذ الطلبات وتسليمها والتواصل بشأنها. لا نرسل رسائل تسويقية إلا بموافقتك، ويمكنك إلغاء الموافقة من حسابك في أي وقت.\n\n## مشاركة البيانات\n\n[مزودو الدفع والرسائل فقط بالقدر اللازم]\n\n## حقوقك\n\nالاطلاع على بياناتك وتصحيحها وطلب حذفها عبر [وسيلة التواصل]." },
  { slug: "returns", title: "سياسة الاسترجاع والاستبدال", content: "## المنتجات الرقمية\n\n[حدد شروط الاسترجاع للاشتراكات والأكواد بعد تسليمها]\n\n## حالات الاسترداد\n\n[مثال: تعذّر التفعيل من جهتنا]\n\n## طريقة الطلب\n\n[عبر الدعم الفني أو صفحة الطلب]" },
  { slug: "terms", title: "الشروط والأحكام", content: "## عام\n\n[الشروط العامة لاستخدام المتجر]\n\n## الأسعار والدفع\n\nالأسعار بالريال السعودي [شاملة/غير شاملة] ضريبة القيمة المضافة.\n\n## التسليم\n\n[آلي فور الدفع أو خلال مدة محددة]" },
];

export const adminPages = new Hono<AppEnv>()
  .get("/pages", requireStaff("design.edit"), async (c) => c.json(await getDb(c.env.DB).select().from(schema.pages).orderBy(asc(schema.pages.sortOrder), asc(schema.pages.title))))
  .get("/pages/:id", requireStaff("design.edit"), async (c) => {
    const p = await getDb(c.env.DB).select().from(schema.pages).where(eq(schema.pages.id, c.req.param("id"))).get();
    if (!p) throw new ApiError(404, "not_found", "الصفحة غير موجودة");
    return c.json(p);
  })
  .post("/pages", requireStaff("design.edit"), async (c) => {
    const b = await parseJson(c, pageInput);
    const row = { ...b, id: newId(), slug: b.slug ?? (slugify(b.title) || newId().slice(0, 8)) };
    try {
      await getDb(c.env.DB).insert(schema.pages).values(row);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط الصفحة مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "page.create", "page", row.id, null, row);
    return c.json(row, 201);
  })
  .put("/pages/:id", requireStaff("design.edit"), async (c) => {
    const b = await parseJson(c, pageInput);
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.pages).where(eq(schema.pages.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "الصفحة غير موجودة");
    const row = { ...b, slug: b.slug ?? before.slug, updatedAt: Date.now() };
    try {
      await db.update(schema.pages).set(row).where(eq(schema.pages.id, before.id));
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط الصفحة مستخدم مسبقًا");
      throw e;
    }
    if (before.slug !== row.slug) {
      await db.insert(schema.redirects).values({ fromPath: `/pages/${before.slug}`, toPath: `/pages/${row.slug}` }).onConflictDoUpdate({ target: schema.redirects.fromPath, set: { toPath: `/pages/${row.slug}` } });
    }
    await audit(c, "page.update", "page", before.id, before, row);
    return c.json({ ok: true });
  })
  .delete("/pages/:id", requireStaff("design.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.pages).where(eq(schema.pages.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "الصفحة غير موجودة");
    await db.delete(schema.pages).where(eq(schema.pages.id, before.id));
    await audit(c, "page.delete", "page", before.id, before, null);
    return c.json({ ok: true });
  })
  /** Creates draft outlines for missing legal pages (never overwrites existing ones). */
  .post("/pages/starters", requireStaff("design.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const existing = new Set((await db.select({ slug: schema.pages.slug }).from(schema.pages)).map((p) => p.slug));
    const toAdd = STARTERS.filter((s) => !existing.has(s.slug)).map((s, i) => ({ ...s, id: newId(), status: "draft" as const, sortOrder: i }));
    if (toAdd.length) await db.insert(schema.pages).values(toAdd);
    await audit(c, "page.starters", "page", null, null, { created: toAdd.map((p) => p.slug) });
    return c.json({ created: toAdd.length });
  });
