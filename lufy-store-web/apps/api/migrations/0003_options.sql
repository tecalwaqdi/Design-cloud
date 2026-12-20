ALTER TABLE `order_items` ADD `option_id` text;--> statement-breakpoint
ALTER TABLE `order_items` ADD `option_label` text;--> statement-breakpoint
ALTER TABLE `order_items` ADD `fields` text;--> statement-breakpoint
ALTER TABLE `products` ADD `option_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `options` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `input_fields` text DEFAULT '[]' NOT NULL;