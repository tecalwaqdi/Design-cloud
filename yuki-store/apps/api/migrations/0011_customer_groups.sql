-- Customer groups (VIP, wholesale…) with an automatic discount and group-only offers
CREATE TABLE customer_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#C9A04A',
  discount_percent INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
ALTER TABLE customers ADD COLUMN group_id TEXT;
CREATE INDEX customers_group_idx ON customers(group_id);
ALTER TABLE offers ADD COLUMN group_ids TEXT NOT NULL DEFAULT '[]';
ALTER TABLE orders ADD COLUMN group_discount_halalas INTEGER NOT NULL DEFAULT 0;
