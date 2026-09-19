CREATE TABLE `milk_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`farm_id` text NOT NULL,
	`cow_id` text NOT NULL,
	`litres` real NOT NULL,
	`entered_by` text NOT NULL,
	`recorded_at` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `milk_sessions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`entered_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `milk_entries_session_cow_unique` ON `milk_entries` (`session_id`,`cow_id`);--> statement-breakpoint
CREATE INDEX `milk_entries_session_idx` ON `milk_entries` (`session_id`);--> statement-breakpoint
CREATE INDEX `milk_entries_cow_idx` ON `milk_entries` (`cow_id`);--> statement-breakpoint
CREATE TABLE `milk_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`farm_date` text NOT NULL,
	`shift` text NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`started_at` text NOT NULL,
	`completed_at` text,
	`created_by` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `milk_sessions_farm_date_idx` ON `milk_sessions` (`farm_id`,`farm_date`);--> statement-breakpoint
CREATE UNIQUE INDEX `milk_sessions_farm_date_shift_unique` ON `milk_sessions` (`farm_id`,`farm_date`,`shift`);