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
  referredBy: text("referred_by"),
  groupId: text("group_id"),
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
    channel: text("channel", { enum: ["whatsapp", "sms", "console", "wa_inbound"] }).notNull(),
    provider: text("provider").notNull(),
    attempts: integer("attempts").notNull().default(0),
    /** wa_inbound: number that actually sent the code from WhatsApp (proof of ownership). */
    verifiedPhone: text("verified_phone"),
    verifiedAt: integer("verified_at"),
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
    refId: text("ref_id"),
    createdAt: createdAt(),
  },
  (t) => [index("message_purpose_idx").on(t.purpose, t.createdAt), index("message_ref_idx").on(t.purpose, t.refId)],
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
    /** One single-choice option group (e.g. "اختر العدد") where each value has its own price. */
    optionName: text("option_name").notNull().default(""),
    options: text("options", { mode: "json" }).$type<{ id: string; label: string; priceHalalas: number; compareAtHalalas?: number | null }[]>().notNull().default(sql`'[]'`),
    /** Information the customer must type before buying (e.g. post link, username). */
    inputFields: text("input_fields", { mode: "json" }).$type<{ id: string; label: string; required: boolean; placeholder?: string }[]>().notNull().default(sql`'[]'`),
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

// ─── Sequences (human order numbers) ─────────────────────────────────────────
export const counters = sqliteTable("counters", {
  name: text("name").primaryKey(),
  value: integer("value").notNull(),
});

// ─── Digital code stock (encrypted; hash prevents duplicates) ────────────────
export const codeStock = sqliteTable(
  "code_stock",
  {
    id: id(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    payloadEnc: text("payload_enc").notNull(),
    codeHash: text("code_hash").notNull(),
    preview: text("preview").notNull(), // e.g. "AB12••••9F" for staff lists
    status: text("status", { enum: ["available", "delivered", "void"] }).notNull().default("available"),
    batch: text("batch"),
    unitId: text("unit_id"),
    deliveredAt: integer("delivered_at"),
    createdBy: text("created_by"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("code_stock_hash_uq").on(t.productId, t.codeHash), index("code_stock_status_idx").on(t.productId, t.status), uniqueIndex("code_stock_unit_uq").on(t.unitId)],
);

// ─── Orders ──────────────────────────────────────────────────────────────────
export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    number: integer("number").notNull(),
    customerId: text("customer_id").notNull().references(() => customers.id),
    status: text("status", { enum: ["pending_payment", "paid", "processing", "delivered", "cancelled", "refunded", "expired"] }).notNull().default("pending_payment"),
    subtotalHalalas: integer("subtotal_halalas").notNull(),
    discountHalalas: integer("discount_halalas").notNull().default(0),
    couponCode: text("coupon_code"),
    fromAbandonedCart: integer("from_abandoned_cart", { mode: "boolean" }).notNull().default(false),
    attribution: text("attribution", { mode: "json" }).$type<Record<string, string>>(),
    offerId: text("offer_id"),
    offerName: text("offer_name"),
    offerDiscountHalalas: integer("offer_discount_halalas").notNull().default(0),
    pointsRedeemed: integer("points_redeemed").notNull().default(0),
    pointsDiscountHalalas: integer("points_discount_halalas").notNull().default(0),
    groupDiscountHalalas: integer("group_discount_halalas").notNull().default(0),
    vatHalalas: integer("vat_halalas").notNull(),
    totalHalalas: integer("total_halalas").notNull(),
    customerNote: text("customer_note"),
    internalNote: text("internal_note"),
    paidAt: integer("paid_at"),
    deliveredAt: integer("delivered_at"),
    cancelledAt: integer("cancelled_at"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at").notNull().default(now),
  },
  (t) => [uniqueIndex("orders_number_uq").on(t.number), index("orders_customer_idx").on(t.customerId, t.createdAt), index("orders_status_idx").on(t.status, t.createdAt)],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: id(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    name: text("name").notNull(),
    image: text("image"),
    unitPriceHalalas: integer("unit_price_halalas").notNull(),
    costHalalas: integer("cost_halalas"),
    qty: integer("qty").notNull(),
    totalHalalas: integer("total_halalas").notNull(),
    optionId: text("option_id"),
    optionLabel: text("option_label"),
    fields: text("fields", { mode: "json" }).$type<{ label: string; value: string }[]>(),
    deliveryMode: text("delivery_mode", { enum: ["automatic", "manual", "none"] }).notNull(),
    productType: text("product_type").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/** One row per delivered unit: qty 3 ⇒ 3 units. Unique (item, index) makes delivery idempotent. */
export const orderUnits = sqliteTable(
  "order_units",
  {
    id: id(),
    orderItemId: text("order_item_id").notNull().references(() => orderItems.id, { onDelete: "cascade" }),
    orderId: text("order_id").notNull(),
    idx: integer("idx").notNull(),
    status: text("status", { enum: ["pending", "delivered", "failed"] }).notNull().default("pending"),
    payloadEnc: text("payload_enc"), // delivered data (code or manual credentials), encrypted
    source: text("source", { enum: ["stock", "manual"] }),
    deliveredBy: text("delivered_by"),
    deliveredAt: integer("delivered_at"),
    sendCount: integer("send_count").notNull().default(0),
  },
  (t) => [uniqueIndex("order_units_uq").on(t.orderItemId, t.idx), index("order_units_order_idx").on(t.orderId)],
);

export const payments = sqliteTable(
  "payments",
  {
    id: id(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // zero | test
    providerRef: text("provider_ref"), // paylinkId
    checkoutUrl: text("checkout_url"),
    amountHalalas: integer("amount_halalas").notNull(),
    status: text("status", { enum: ["pending", "paid", "failed", "expired", "mismatch", "refunded"] }).notNull().default("pending"),
    method: text("method"),
    feeHalalas: integer("fee_halalas"),
    providerOrderId: text("provider_order_id"),
    raw: text("raw", { mode: "json" }),
    checks: integer("checks").notNull().default(0),
    lastCheckedAt: integer("last_checked_at"),
    paidAt: integer("paid_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("payments_ref_uq").on(t.provider, t.providerRef), index("payments_status_idx").on(t.status, t.createdAt), index("payments_order_idx").on(t.orderId)],
);

export const orderEvents = sqliteTable(
  "order_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    message: text("message").notNull(),
    data: text("data", { mode: "json" }),
    actorType: text("actor_type").notNull(),
    actorName: text("actor_name"),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.id)],
);

// ─── WhatsApp inbound (free login + 24h service window) ──────────────────────
/** Last time each phone messaged the store: inside 24h, replies are free service messages. */
export const waContacts = sqliteTable("wa_contacts", {
  phone: text("phone").primaryKey(), // E.164
  name: text("name"),
  lastInboundAt: integer("last_inbound_at").notNull(),
});

/** Inbound messages (idempotency by Meta message id + support history). */
export const waInbound = sqliteTable(
  "wa_inbound",
  {
    id: text("id").primaryKey(), // wamid
    fromPhone: text("from_phone").notNull(),
    body: text("body"),
    handled: text("handled"), // login | unknown_code | ignored
    createdAt: createdAt(),
  },
  (t) => [index("wa_inbound_from_idx").on(t.fromPhone, t.createdAt)],
);

// ─── Reviews ─────────────────────────────────────────────────────────────────
export const reviews = sqliteTable(
  "reviews",
  {
    id: id(),
    productId: text("product_id"), // null = store review (testimonial)
    orderId: text("order_id"),
    customerId: text("customer_id"),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    body: text("body").notNull().default(""),
    isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["pending", "published", "hidden"] }).notNull().default("pending"),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    reply: text("reply"),
    repliedAt: integer("replied_at"),
    source: text("source").notNull().default("native"),
    legacyId: text("legacy_id"),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_product_idx").on(t.productId, t.status), index("reviews_status_idx").on(t.status, t.createdAt), uniqueIndex("reviews_order_product_uq").on(t.orderId, t.productId)],
);

// ─── Coupons ─────────────────────────────────────────────────────────────────
export const coupons = sqliteTable("coupons", {
  id: id(),
  code: text("code").notNull().unique(), // uppercase
  kind: text("kind", { enum: ["percent", "fixed"] }).notNull(),
  value: integer("value").notNull(), // percent (1-100) or halalas
  maxDiscountHalalas: integer("max_discount_halalas"),
  minSubtotalHalalas: integer("min_subtotal_halalas"),
  startsAt: integer("starts_at"),
  endsAt: integer("ends_at"),
  usageLimit: integer("usage_limit"),
  perCustomerLimit: integer("per_customer_limit"),
  usedCount: integer("used_count").notNull().default(0),
  productIds: text("product_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  categoryIds: text("category_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  firstOrderOnly: integer("first_order_only", { mode: "boolean" }).notNull().default(false),
  purpose: text("purpose").notNull().default("general"), // general | cart_recovery | influencer
  note: text("note").notNull().default(""),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const offers = sqliteTable("offers", {
  id: id(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["sale", "qty", "cart"] }).notNull(),
  discountType: text("discount_type", { enum: ["percent", "fixed"] }).notNull(),
  value: integer("value").notNull(), // percent (1-100) or halalas
  minQty: integer("min_qty"),
  minSubtotalHalalas: integer("min_subtotal_halalas"),
  maxDiscountHalalas: integer("max_discount_halalas"),
  productIds: text("product_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  categoryIds: text("category_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  startsAt: integer("starts_at"),
  endsAt: integer("ends_at"),
  stackWithCoupon: integer("stack_with_coupon", { mode: "boolean" }).notNull().default(true),
  badge: text("badge").notNull().default(""),
  /** Only customers in these groups get the offer (empty = everyone). */
  groupIds: text("group_ids", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const tickets = sqliteTable("tickets", {
  id: id(),
  number: integer("number").notNull().unique(),
  customerId: text("customer_id").notNull().references(() => customers.id),
  orderId: text("order_id"),
  subject: text("subject").notNull(),
  category: text("category", { enum: ["order", "activation", "payment", "refund", "other"] }).notNull().default("other"),
  status: text("status", { enum: ["open", "answered", "closed"] }).notNull().default("open"),
  priority: text("priority", { enum: ["normal", "high"] }).notNull().default("normal"),
  assignedStaffId: text("assigned_staff_id"),
  customerUnread: integer("customer_unread", { mode: "boolean" }).notNull().default(false),
  staffUnread: integer("staff_unread", { mode: "boolean" }).notNull().default(true),
  lastMessageAt: integer("last_message_at").notNull(),
  closedAt: integer("closed_at"),
  createdAt: createdAt(),
});

export const ticketMessages = sqliteTable("ticket_messages", {
  id: id(),
  ticketId: text("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
  authorType: text("author_type", { enum: ["customer", "staff", "system"] }).notNull(),
  authorName: text("author_name"),
  body: text("body").notNull(),
  internal: integer("internal", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const pointsLedger = sqliteTable("points_ledger", {
  id: id(),
  customerId: text("customer_id").notNull(),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(), // earn | redeem | referral_referrer | referral_welcome | refund_earn | refund_redeem | adjust
  orderId: text("order_id"),
  note: text("note"),
  createdAt: createdAt(),
});

export const customerGroups = sqliteTable("customer_groups", {
  id: id(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#C9A04A"),
  discountPercent: integer("discount_percent").notNull().default(0),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
});

export const couponRedemptions = sqliteTable(
  "coupon_redemptions",
  {
    orderId: text("order_id").primaryKey(),
    couponId: text("coupon_id").notNull(),
    customerId: text("customer_id").notNull(),
    discountHalalas: integer("discount_halalas").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("coupon_redemptions_coupon_idx").on(t.couponId, t.customerId)],
);

// ─── Server-side carts (abandoned cart recovery) ─────────────────────────────
export const carts = sqliteTable(
  "carts",
  {
    customerId: text("customer_id").primaryKey(),
    items: text("items", { mode: "json" }).$type<unknown[]>().notNull(),
    subtotalHalalas: integer("subtotal_halalas").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
    remindedAt: integer("reminded_at"),
    remindCount: integer("remind_count").notNull().default(0),
    recoveryCoupon: text("recovery_coupon"),
    recoveredOrderId: text("recovered_order_id"),
  },
  (t) => [index("carts_updated_idx").on(t.updatedAt)],
);
