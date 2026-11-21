import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch() * 1000)`;
const id = () => text("id").primaryKey();
const createdAt = () => integer("created_at", { mode: "number" }).notNull().default(now);

// ─── Settings (key/value JSON) ───────────────────────────────────────────────
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at").notNull().default(now),
});

// ─── Staff, roles, sessions, audit ───────────────────────────────────────────
export const roles = sqliteTable("roles", {
  id: id(),
  name: text("name").notNull().unique(),
  permissions: text("permissions", { mode: "json" }).$type<string[]>().notNull(),
  isOwner: integer("is_owner", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const staff = sqliteTable("staff", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  roleId: text("role_id").notNull().references(() => roles.id),
  totpSecret: text("totp_secret"), // encrypted (AES-GCM, base64)
  totpEnabled: integer("totp_enabled", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: integer("locked_until"),
  lastLoginAt: integer("last_login_at"),
  createdAt: createdAt(),
});

export const staffSessions = sqliteTable(
  "staff_sessions",
  {
    id: id(), // sha-256 of the session token
    staffId: text("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
    stage: text("stage", { enum: ["2fa_pending", "2fa_setup", "active"] }).notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    expiresAt: integer("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("staff_sessions_staff_idx").on(t.staffId)],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorType: text("actor_type", { enum: ["staff", "system", "customer", "api_key"] }).notNull(),
    actorId: text("actor_id"),
    actorName: text("actor_name"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    before: text("before", { mode: "json" }),
    after: text("after", { mode: "json" }),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_entity_idx").on(t.entityType, t.entityId), index("audit_created_idx").on(t.createdAt)],
);

// ─── Customers & OTP ─────────────────────────────────────────────────────────
export const customers = sqliteTable("customers", {
  id: id(),
  phone: text("phone").notNull().unique(), // E.164
  name: text("name"),
  email: text("email"),
  locale: text("locale").notNull().default("ar"),
  isBlocked: integer("is_blocked", { mode: "boolean" }).notNull().default(false),
  notes: text("notes"),
  walletHalalas: integer("wallet_halalas").notNull().default(0),
  points: integer("points").notNull().default(0),
  referralCode: text("referral_code").notNull().unique(),
  marketingWhatsapp: integer("marketing_whatsapp", { mode: "boolean" }).notNull().default(false),
  marketingSms: integer("marketing_sms", { mode: "boolean" }).notNull().default(false),
  marketingEmail: integer("marketing_email", { mode: "boolean" }).notNull().default(false),
  consentLog: text("consent_log", { mode: "json" }).$type<{ at: number; field: string; value: boolean; ip?: string }[]>().notNull().default(sql`'[]'`),
  lastLoginAt: integer("last_login_at"),
  createdAt: createdAt(),
});

export const customerSessions = sqliteTable("customer_sessions", {
  id: id(), // sha-256 of token
  customerId: text("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: createdAt(),
});

export const otpChallenges = sqliteTable(
  "otp_challenges",
  {
    id: id(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    channel: text("channel", { enum: ["whatsapp", "sms", "console"] }).notNull(),
    provider: text("provider").notNull(),
    attempts: integer("attempts").notNull().default(0),
    ip: text("ip"),
    expiresAt: integer("expires_at").notNull(),
    consumedAt: integer("consumed_at"),
    createdAt: createdAt(),
  },
  (t) => [index("otp_phone_idx").on(t.phone, t.createdAt), index("otp_ip_idx").on(t.ip, t.createdAt)],
);

/** Generic fixed-window rate-limit counters. */
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});

/** Outbound message log (OTP, notifications) for cost tracking & debugging. */
export const messageLog = sqliteTable(
  "message_log",
  {
    id: id(),
    channel: text("channel").notNull(),
    provider: text("provider").notNull(),
    to: text("to_addr").notNull(),
    purpose: text("purpose").notNull(),
    status: text("status").notNull(),
    providerId: text("provider_id"),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("message_purpose_idx").on(t.purpose, t.createdAt)],
);

// ─── Catalog ─────────────────────────────────────────────────────────────────
export const categories = sqliteTable(
  "categories",
  {
    id: id(),
    parentId: text("parent_id"),
    slug: text("slug").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull().default(""),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    legacyId: text("legacy_id"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("categories_slug_uq").on(t.slug)],
);

export const products = sqliteTable(
  "products",
  {
    id: id(),
    type: text("type", { enum: ["digital_code", "service", "physical", "bundle", "subscription", "gift_card"] }).notNull(),
    status: text("status", { enum: ["draft", "active", "hidden", "archived"] }).notNull().default("draft"),
    slug: text("slug").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull().default(""),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    sku: text("sku"),
    priceHalalas: integer("price_halalas").notNull(),
    compareAtHalalas: integer("compare_at_halalas"),
    costHalalas: integer("cost_halalas"),
    deliveryMode: text("delivery_mode", { enum: ["automatic", "manual", "none"] }).notNull().default("manual"),
    durationDays: integer("duration_days"),
    maxPerCustomer: integer("max_per_customer"),
    lowStockAt: integer("low_stock_at"),
    images: text("images", { mode: "json" }).$type<{ url: string; alt?: string }[]>().notNull().default(sql`'[]'`),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    legacyId: text("legacy_id"),
    legacyUrl: text("legacy_url"),
    ratingAvg: integer("rating_avg_x100").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    salesCount: integer("sales_count").notNull().default(0),
    deletedAt: integer("deleted_at"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at").notNull().default(now),
  },
  (t) => [uniqueIndex("products_slug_uq").on(t.slug), index("products_status_idx").on(t.status, t.sortOrder)],
);

export const productCategories = sqliteTable(
  "product_categories",
  {
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("product_categories_pk").on(t.productId, t.categoryId), index("product_categories_cat_idx").on(t.categoryId)],
);

export const redirects = sqliteTable("redirects", {
  fromPath: text("from_path").primaryKey(),
  toPath: text("to_path").notNull(),
  code: integer("code").notNull().default(301),
  hits: integer("hits").notNull().default(0),
});

// ─── Content pages (policies, about, landing) ────────────────────────────────
export const pages = sqliteTable(
  "pages",
  {
    id: id(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull().default(""),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    showInFooter: integer("show_in_footer", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    updatedAt: integer("updated_at").notNull().default(now),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("pages_slug_uq").on(t.slug)],
);
