ALTER TABLE `task_proofs` ADD `phase` text DEFAULT 'PRIMARY' NOT NULL;

CREATE TABLE `task_worker_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`task_instance_id` text NOT NULL,
	`user_id` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`task_instance_id`) REFERENCES `task_instances`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `task_worker_notes_task_idx` ON `task_worker_notes` (`task_instance_id`);

CREATE TABLE `problems` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`reporter_id` text NOT NULL,
	`type` text NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`location_text` text,
	`note` text,
	`cow_id` text,
	`photo_key` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`resolved_at` text,
	`resolved_by` text,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`resolved_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `problems_status_idx` ON `problems` (`status`);
--> statement-breakpoint
CREATE INDEX `problems_reporter_idx` ON `problems` (`reporter_id`);

CREATE TABLE `cow_medical_records` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`cow_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`note` text,
	`photo_key` text,
	`recorded_at` text NOT NULL,
	`recorded_by` text NOT NULL,
	`resolved_at` text,
	`resolved_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recorded_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`resolved_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `cow_medical_cow_idx` ON `cow_medical_records` (`cow_id`);
