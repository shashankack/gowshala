ALTER TABLE `farms` ADD `milk_rate_per_litre` real DEFAULT 50 NOT NULL;

CREATE TABLE `fodder_items` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`name` text NOT NULL,
	`quantity` real DEFAULT 0 NOT NULL,
	`unit` text DEFAULT 'kg' NOT NULL,
	`days_left` integer DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `fodder_items_farm_idx` ON `fodder_items` (`farm_id`);

CREATE TABLE `milk_buyers` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `milk_buyers_farm_name_unique` ON `milk_buyers` (`farm_id`,`name`);

CREATE TABLE `milk_ledger_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`buyer_id` text NOT NULL,
	`kind` text NOT NULL,
	`litres` real DEFAULT 0 NOT NULL,
	`rate` real DEFAULT 0 NOT NULL,
	`amount` real NOT NULL,
	`note` text,
	`recorded_by` text,
	`recorded_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`buyer_id`) REFERENCES `milk_buyers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recorded_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `milk_ledger_buyer_idx` ON `milk_ledger_entries` (`buyer_id`);
--> statement-breakpoint
CREATE INDEX `milk_ledger_farm_idx` ON `milk_ledger_entries` (`farm_id`,`recorded_at`);
