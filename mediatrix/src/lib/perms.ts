/** Admin permissions (shared by the dashboard UI and the server checks). */
export const PERMS = [
  { k: "orders.view", label: "عرض الطلبات", group: "الطلبات" },
  { k: "orders.manage", label: "تحديث الطلبات (الحالة، الدفع، الشحنة، الملاحظات)", group: "الطلبات" },
  { k: "orders.delete", label: "حذف الطلبات", group: "الطلبات" },
  { k: "customers.view", label: "عرض العملاء وبياناتهم", group: "الطلبات" },
  { k: "products.manage", label: "إضافة وتعديل وحذف المنتجات", group: "المنتجات" },
  { k: "stock.manage", label: "تعديل الأسعار والمخزون", group: "المنتجات" },
  { k: "categories.manage", label: "إدارة الأقسام", group: "المنتجات" },
  { k: "coupons.manage", label: "أكواد الخصم", group: "التسويق" },
  { k: "appearance.manage", label: "الواجهة والبنرات وفتح/إغلاق المتجر", group: "التسويق" },
  { k: "countries.manage", label: "إعدادات الدولة (العملة، الضريبة، المدن، البنك)", group: "الإعدادات" },
  { k: "shipping.manage", label: "طرق الشحن والمناطق والرسوم", group: "الإعدادات" },
  { k: "payments.manage", label: "بوابات الدفع ومفاتيحها", group: "الإعدادات" },
  { k: "policies.manage", label: "السياسات", group: "الإعدادات" },
  { k: "site.manage", label: "محتوى الموقع التعريفي", group: "الموقع" },
  { k: "messages.view", label: "رسائل التواصل", group: "الموقع" },
  { k: "backups.manage", label: "النسخ الاحتياطية والاستعادة", group: "النظام" },
  { k: "users.manage", label: "إدارة المستخدمين والصلاحيات", group: "النظام" },
] as const;
export type Perm = (typeof PERMS)[number]["k"];
export const ALL_PERMS = PERMS.map((p) => p.k) as Perm[];

export const PRESETS: { k: string; label: string; desc: string; perms: Perm[] }[] = [
  {
    k: "country",
    label: "مدير دولة",
    desc: "يدير كل شي في دولته: الطلبات، الأسعار والمخزون، الشحن، إعدادات الدولة",
    perms: ["orders.view", "orders.manage", "customers.view", "stock.manage", "shipping.manage", "countries.manage", "coupons.manage"],
  },
  { k: "orders", label: "موظف طلبات", desc: "يشوف الطلبات ويحدّث حالتها ورقم الشحنة", perms: ["orders.view", "orders.manage", "customers.view"] },
  { k: "catalog", label: "مدخل منتجات", desc: "يضيف ويعدّل المنتجات والأقسام والأسعار", perms: ["products.manage", "stock.manage", "categories.manage"] },
  { k: "marketing", label: "تسويق", desc: "البنرات وأكواد الخصم ومحتوى الموقع", perms: ["appearance.manage", "coupons.manage", "site.manage"] },
];

/** What the dashboard knows about the signed-in person. */
export interface MeView {
  id: string;
  name: string;
  username: string;
  owner: boolean;
  /** ["*"] = every country. */
  countries: string[];
  perms: Perm[];
}

export const has = (me: Pick<MeView, "perms">, p: Perm) => me.perms.includes(p);
export const inCountry = (me: Pick<MeView, "countries">, id: string) => me.countries.includes("*") || me.countries.includes(id);
export const allCountries = (me: Pick<MeView, "countries">) => me.countries.includes("*");
