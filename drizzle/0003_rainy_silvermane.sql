CREATE TABLE `task_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`task_instance_id` text NOT NULL,
	`user_id` text NOT NULL,
	`assigned_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`task_instance_id`) REFERENCES `task_instances`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_assignments_instance_user_unique` ON `task_assignments` (`task_instance_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `task_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_categories_farm_code_unique` ON `task_categories` (`farm_id`,`code`);--> statement-breakpoint
CREATE TABLE `task_instances` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`template_id` text NOT NULL,
	`template_version_id` text NOT NULL,
	`schedule_rule_id` text NOT NULL,
	`occurrence_key` text NOT NULL,
	`name` text NOT NULL,
	`instructions` text,
	`category_name` text NOT NULL,
	`proof_type` text DEFAULT 'NONE' NOT NULL,
	`proof_min_seconds` integer DEFAULT 5 NOT NULL,
	`proof_max_seconds` integer DEFAULT 10 NOT NULL,
	`quantity_required` integer DEFAULT false NOT NULL,
	`quantity_unit` text,
	`status` text DEFAULT 'SCHEDULED' NOT NULL,
	`due_start_at` text NOT NULL,
	`due_end_at` text NOT NULL,
	`grace_until_at` text NOT NULL,
	`location_id` text,
	`scope_type` text DEFAULT 'GENERAL' NOT NULL,
	`scope_id` text,
	`started_at` text,
	`completed_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`template_id`) REFERENCES `task_templates`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`template_version_id`) REFERENCES `task_template_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_rule_id`) REFERENCES `task_schedule_rules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`location_id`) REFERENCES `farm_locations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `task_instances_occurrence_unique` ON `task_instances` (`occurrence_key`);--> statement-breakpoint
CREATE TABLE `task_schedule_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`schedule_type` text NOT NULL,
	`window_start` text,
	`window_end` text,
	`interval_days` integer,
	`weekdays_json` text,
	`start_date` text,
	`end_date` text,
	`grace_minutes` integer DEFAULT 15 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `task_templates`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `task_template_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`name` text NOT NULL,
	`category_id` text NOT NULL,
	`category_name` text NOT NULL,
	`description` text,
	`instructions` text,
	`scope_type` text DEFAULT 'GENERAL' NOT NULL,
	`scope_id` text,
	`assignee_type` text DEFAULT 'USER' NOT NULL,
	`assignee_id` text,
	`proof_type` text DEFAULT 'NONE' NOT NULL,
	`proof_min_seconds` integer DEFAULT 5 NOT NULL,
	`proof_max_seconds` integer DEFAULT 10 NOT NULL,
	`quantity_required` integer DEFAULT false NOT NULL,
	`quantity_unit` text,
	`notes_required` integer DEFAULT false NOT NULL,
	`location_required` integer DEFAULT false NOT NULL,
	`cow_required` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `task_templates`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `task_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`instructions` text,
	`is_active` integer DEFAULT true NOT NULL,
	`current_version_id` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `task_categories`(`id`) ON UPDATE no action ON DELETE no action
);
