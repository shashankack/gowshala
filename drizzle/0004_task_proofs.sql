CREATE TABLE `task_proofs` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`task_instance_id` text NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`server_started_at` text NOT NULL,
	`server_received_at` text,
	`device_captured_at` text,
	`duration_seconds` integer,
	`mime_type` text,
	`size_bytes` integer,
	`content_hash` text,
	`r2_object_key` text,
	`user_agent` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`task_instance_id`) REFERENCES `task_instances`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `task_proofs_task_instance_idx` ON `task_proofs` (`task_instance_id`);--> statement-breakpoint
CREATE INDEX `task_proofs_user_idx` ON `task_proofs` (`user_id`);