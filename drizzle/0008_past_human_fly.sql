CREATE TABLE `expense_presets` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`amount` real NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `expense_presets_farm_active_idx` ON `expense_presets` (`farm_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `expense_presets_category_idx` ON `expense_presets` (`category_id`);--> statement-breakpoint
ALTER TABLE `expenses` ADD `preset_id` text REFERENCES expense_presets(id);--> statement-breakpoint
ALTER TABLE `farms` ADD `expense_custom_allowed` integer DEFAULT true NOT NULL;