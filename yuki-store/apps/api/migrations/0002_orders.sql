CREATE TABLE `code_stock` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`payload_enc` text NOT NULL,
	`code_hash` text NOT NULL,
	`preview` text NOT NULL,
	`status` text DEFAULT 'available' NOT NULL,
	`batch` text,
	`unit_id` text,
	`delivered_at` integer,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `code_stock_hash_uq` ON `code_stock` (`product_id`,`code_hash`);--> statement-breakpoint
CREATE INDEX `code_stock_status_idx` ON `code_stock` (`product_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `code_stock_unit_uq` ON `code_stock` (`unit_id`);--> statement-breakpoint
CREATE TABLE `counters` (
	`name` text PRIMARY KEY NOT NULL,
	`value` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` text NOT NULL,
	`type` text NOT NULL,
	`message` text NOT NULL,
	`data` text,
	`actor_type` text NOT NULL,
	`actor_name` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `order_events_order_idx` ON `order_events` (`order_id`,`id`);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`product_id` text NOT NULL,
	`name` text NOT NULL,
	`image` text,
	`unit_price_halalas` integer NOT NULL,
	`cost_halalas` integer,
	`qty` integer NOT NULL,
	`total_halalas` integer NOT NULL,
	`delivery_mode` text NOT NULL,
	`product_type` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `order_items_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_units` (
	`id` text PRIMARY KEY NOT NULL,
	`order_item_id` text NOT NULL,
	`order_id` text NOT NULL,
	`idx` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`payload_enc` text,
	`source` text,
	`delivered_by` text,
	`delivered_at` integer,
	`send_count` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_units_uq` ON `order_units` (`order_item_id`,`idx`);--> statement-breakpoint
CREATE INDEX `order_units_order_idx` ON `order_units` (`order_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`number` integer NOT NULL,
	`customer_id` text NOT NULL,
	`status` text DEFAULT 'pending_payment' NOT NULL,
	`subtotal_halalas` integer NOT NULL,
	`discount_halalas` integer DEFAULT 0 NOT NULL,
	`vat_halalas` integer NOT NULL,
	`total_halalas` integer NOT NULL,
	`customer_note` text,
	`internal_note` text,
	`paid_at` integer,
	`delivered_at` integer,
	`cancelled_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_number_uq` ON `orders` (`number`);--> statement-breakpoint
CREATE INDEX `orders_customer_idx` ON `orders` (`customer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_ref` text,
	`checkout_url` text,
	`amount_halalas` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`method` text,
	`fee_halalas` integer,
	`provider_order_id` text,
	`raw` text,
	`checks` integer DEFAULT 0 NOT NULL,
	`last_checked_at` integer,
	`paid_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payments_ref_uq` ON `payments` (`provider`,`provider_ref`);--> statement-breakpoint
CREATE INDEX `payments_status_idx` ON `payments` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `payments_order_idx` ON `payments` (`order_id`);