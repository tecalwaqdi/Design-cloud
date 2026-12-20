-- Loyalty points + referrals
ALTER TABLE customers ADD COLUMN referred_by TEXT;
ALTER TABLE orders ADD COLUMN points_redeemed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN points_discount_halalas INTEGER NOT NULL DEFAULT 0;
CREATE TABLE points_ledger (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  order_id TEXT,
  note TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX points_ledger_once ON points_ledger(order_id, reason, customer_id) WHERE order_id IS NOT NULL;
CREATE INDEX points_ledger_customer_idx ON points_ledger(customer_id, created_at);
