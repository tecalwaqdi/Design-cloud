-- Automatic offers (no code): sale on products, quantity discount, cart threshold discount
CREATE TABLE offers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  discount_type TEXT NOT NULL,
  value INTEGER NOT NULL,
  min_qty INTEGER,
  min_subtotal_halalas INTEGER,
  max_discount_halalas INTEGER,
  product_ids TEXT NOT NULL DEFAULT '[]',
  category_ids TEXT NOT NULL DEFAULT '[]',
  starts_at INTEGER,
  ends_at INTEGER,
  stack_with_coupon INTEGER NOT NULL DEFAULT 1,
  badge TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
ALTER TABLE orders ADD COLUMN offer_id TEXT;
ALTER TABLE orders ADD COLUMN offer_name TEXT;
ALTER TABLE orders ADD COLUMN offer_discount_halalas INTEGER NOT NULL DEFAULT 0;
