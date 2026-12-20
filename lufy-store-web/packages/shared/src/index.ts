import { z } from "zod";

/** Every permission the admin understands. Roles store a subset of these keys. */
export const PERMISSIONS = {
  "dashboard.view": "عرض لوحة المعلومات",
  "products.view": "عرض المنتجات",
  "products.edit": "إضافة وتعديل المنتجات",
  "products.delete": "حذف المنتجات",
  "categories.edit": "إدارة الأقسام",
  "codes.view": "عرض مخزون الأكواد",
  "codes.reveal": "كشف الأكواد كاملة",
  "orders.view": "عرض الطلبات",
  "orders.edit": "تعديل الطلبات والتسليم",
  "orders.refund": "الاسترداد",
  "customers.view": "عرض العملاء",
  "customers.pii": "عرض بيانات العملاء الحساسة (الجوال كاملًا)",
  "customers.edit": "تعديل العملاء والأرصدة",
  "marketing.edit": "الكوبونات والعروض والتسويق",
  "reviews.edit": "إدارة التقييمات",
  "design.edit": "تصميم المتجر والصفحات",
  "reports.view": "التقارير",
  "finance.view": "المالية",
  "support.edit": "الدعم الفني",
  "settings.edit": "الإعدادات",
  "staff.manage": "الموظفون والصلاحيات",
  "audit.view": "سجل الأنشطة",
} as const;

export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

/** Normalise a Saudi (or international) phone number to E.164. Returns null when invalid. */
export function normalizePhone(input: string, defaultCountry = "966"): string | null {
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  let s = input.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d))).replace(/[\s\-()]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("+")) {
    s = s.slice(1);
  } else if (s.startsWith("05") && s.length === 10) {
    s = defaultCountry + s.slice(1);
  } else if (s.startsWith("5") && s.length === 9) {
    s = defaultCountry + s;
  }
  if (!/^\d{8,15}$/.test(s)) return null;
  if (s.startsWith("966") && !/^9665\d{8}$/.test(s)) return null;
  return "+" + s;
}

/** Mask a phone for staff without customers.pii: +9665•••••123 */
export function maskPhone(phone: string): string {
  if (phone.length < 7) return "•••";
  return phone.slice(0, 5) + "•".repeat(phone.length - 8) + phone.slice(-3);
}

export const localized = z.object({ ar: z.string().min(1), en: z.string().optional().default("") });
export type Localized = z.infer<typeof localized>;

export const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u, "الرابط يقبل الحروف والأرقام والشرطة فقط");

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export const PAYMENT_BADGES = ["mada", "visa", "mastercard", "applepay", "stcpay", "tabby", "tamara"] as const;

export const DEFAULT_FAQ = [
  { q: "كيف أستلم طلبي؟", a: "بعد إتمام الدفع تظهر بيانات طلبك في صفحة «طلباتي» داخل حسابك، ويصلك إشعار على واتساب." },
  { q: "متى يصلني الطلب؟", a: "المنتجات المعلَّمة بـ«فوري» تصلك تلقائيًا بعد الدفع مباشرة، وباقي الطلبات يجهزها فريقنا بعد مراجعتها." },
  { q: "ما طرق الدفع المتاحة؟", a: "مدى وApple Pay والبطاقات الائتمانية وغيرها حسب ما يظهر في صفحة الدفع، وجميع المدفوعات مشفّرة." },
  { q: "واجهت مشكلة في التفعيل، ماذا أفعل؟", a: "تواصل معنا عبر واتساب مع رقم طلبك، وسيساعدك فريق الدعم مباشرة." },
  { q: "هل أحتاج إلى إنشاء حساب؟", a: "يكفي رقم جوالك؛ نرسل لك رمز تحقق ويُنشأ حسابك تلقائيًا في أول طلب." },
];

/** Menu link: site-relative path or an https URL (never javascript: etc.). */
export const menuItem = z.object({
  label: z.string().trim().min(1).max(60),
  url: z.string().trim().max(300).regex(/^(\/[^\s]*|https:\/\/[^\s]+)$/, "الرابط يجب أن يبدأ بـ / أو https://"),
});
export type MenuItem = z.infer<typeof menuItem>;

export const themeSettingsSchema = z.object({
  storeName: localized,
  tagline: z.string().default(""),
  logoUrl: z.string().default(""),
  faviconUrl: z.string().default(""),
  // LUFY identity: dark charcoal + gold
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#8B5CF6"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#C084FC"),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0B0812"),
  cardColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#171022"),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#F4F4F5"),
  fontFamily: z.string().default("IBM Plex Sans Arabic"),
  /** Top announcement bar. Each line of `text` is one message; with `animate` they scroll as a marquee. */
  announcement: z
    .object({
      enabled: z.boolean().default(false),
      text: z.string().max(1000).default(""),
      link: z.string().default(""),
      bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#8B5CF6"),
      textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#111111"),
      animate: z.boolean().default(true),
      speed: z.enum(["slow", "normal", "fast"]).default("normal"),
      /** Optional coupon shown as a tap-to-copy chip (also pre-fills it in the cart). */
      coupon: z.string().max(40).default(""),
    })
    .default({}),
  whatsapp: z.string().default(""),
  /** Floating WhatsApp chat button on the storefront. */
  waButton: z
    .object({
      enabled: z.boolean().default(true),
      /** true: the button opens WhatsApp straight away; false: a chat card with quick topics first. */
      direct: z.boolean().default(true),
      label: z.string().max(30).default("تواصل معنا"),
      greeting: z.string().max(160).default("أهلًا بك في لوفي ستور 👋 كيف نقدر نساعدك؟"),
      topics: z.array(z.string().max(40)).max(5).default(["استفسار عن منتج", "مشكلة في طلب", "طرق الدفع"]),
      hours: z.string().max(60).default("نرد عادة خلال دقائق"),
    })
    .default({}),
  social: z
    .object({ instagram: z.string().default(""), tiktok: z.string().default(""), snapchat: z.string().default(""), x: z.string().default(""), youtube: z.string().default("") })
    .default({}),
  footerText: z.string().default(""),
  /** Product card details */
  cards: z.object({ showDiscountBadge: z.boolean().default(true), showCompareAt: z.boolean().default(true) }).default({}),
  paymentBadges: z.array(z.enum(PAYMENT_BADGES)).default(["stcpay", "applepay", "mastercard", "visa", "mada"]),
  /** Home layout: category circles + one product carousel per category. */
  home: z
    .object({
      showCategoryCircles: z.boolean().default(true),
      categorySections: z.boolean().default(true),
      productsPerSection: z.number().int().min(2).max(24).default(10),
      showHero: z.boolean().default(false),
      /** App-style bottom navigation on phones (off = full top bar like the RMZ theme). */
      mobileBottomNav: z.boolean().default(false),
      /** Category circles in this order (empty = all main categories). Label overrides the category name. */
      circles: z.array(z.object({ categoryId: z.string(), label: z.string().max(60).default("") })).max(12).default([]),
      /** Product sections in this order (empty = one per main category). Title overrides the category name. */
      sections: z.array(z.object({ categoryId: z.string(), title: z.string().max(80).default("") })).max(12).default([]),
      /** Trust strip under the circles, "how it works" steps and the FAQ block. */
      showTrustStrip: z.boolean().default(true),
      showHowItWorks: z.boolean().default(true),
      showFaq: z.boolean().default(true),
    })
    .default({}),
  /** Custom navigation. Empty = automatic (categories in the menu, default footer links). */
  menus: z
    .object({
      main: z.array(menuItem.extend({ children: z.array(menuItem).max(20).default([]) })).max(20).default([]),
      footer: z.array(z.object({ title: z.string().max(40), links: z.array(menuItem).max(15).default([]) })).max(4).default([]),
    })
    .default({}),
  /** Frequently asked questions (home + product pages). */
  faq: z.array(z.object({ q: z.string().max(160), a: z.string().max(1000) })).max(20).default(DEFAULT_FAQ),
});
export type ThemeSettings = z.infer<typeof themeSettingsSchema>;

export const DEFAULT_THEME: ThemeSettings = themeSettingsSchema.parse({
  storeName: { ar: "لوفي ستور", en: "LUFY STORE" },
  footerText: "لوفي ستور يوفر لك أفضل الخدمات والاشتراكات الرقمية في مكان واحد، من تطبيقات بلس والاشتراكات الترفيهية إلى البطاقات والأكواد الرقمية، مع دعم مباشر، وتجربة شراء سهلة وآمنة.",
});
