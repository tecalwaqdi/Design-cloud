ALTER TABLE `message_log` ADD `ref_id` text;--> statement-breakpoint
CREATE INDEX `message_ref_idx` ON `message_log` (`purpose`,`ref_id`);