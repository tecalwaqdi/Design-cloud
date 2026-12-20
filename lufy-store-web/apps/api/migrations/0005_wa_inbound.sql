CREATE TABLE `wa_contacts` (
	`phone` text PRIMARY KEY NOT NULL,
	`name` text,
	`last_inbound_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wa_inbound` (
	`id` text PRIMARY KEY NOT NULL,
	`from_phone` text NOT NULL,
	`body` text,
	`handled` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `wa_inbound_from_idx` ON `wa_inbound` (`from_phone`,`created_at`);--> statement-breakpoint
ALTER TABLE `otp_challenges` ADD `verified_phone` text;--> statement-breakpoint
ALTER TABLE `otp_challenges` ADD `verified_at` integer;