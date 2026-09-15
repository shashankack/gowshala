CREATE TABLE `cow_group_members` (
	`group_id` text NOT NULL,
	`cow_id` text NOT NULL,
	`added_at` text DEFAULT (datetime('now')) NOT NULL,
	PRIMARY KEY(`group_id`, `cow_id`),
	FOREIGN KEY (`group_id`) REFERENCES `cow_groups`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `cow_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`name` text NOT NULL,
	`code` text,
	`description` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cow_groups_farm_name_unique` ON `cow_groups` (`farm_id`,`name`);--> statement-breakpoint
CREATE TABLE `cow_tag_history` (
	`id` text PRIMARY KEY NOT NULL,
	`cow_id` text NOT NULL,
	`tag_number` text NOT NULL,
	`active_from` text DEFAULT (datetime('now')) NOT NULL,
	`active_to` text,
	`is_current` integer DEFAULT true NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cow_tag_history_current_tag_unique` ON `cow_tag_history` (`tag_number`) WHERE "cow_tag_history"."is_current" = 1;--> statement-breakpoint
CREATE UNIQUE INDEX `cow_tag_history_one_current_per_cow` ON `cow_tag_history` (`cow_id`) WHERE "cow_tag_history"."is_current" = 1;--> statement-breakpoint
CREATE TABLE `cows` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`internal_code` text NOT NULL,
	`current_tag_number` text,
	`name` text NOT NULL,
	`breed` text,
	`gender` text DEFAULT 'FEMALE' NOT NULL,
	`date_of_birth` text,
	`approximate_age_years` integer,
	`acquisition_date` text,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`photo_key` text,
	`location_id` text,
	`notes` text,
	`lactation_status` text,
	`lactation_number` integer,
	`last_calving_date` text,
	`pregnancy_status` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`location_id`) REFERENCES `farm_locations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cows_farm_internal_code_unique` ON `cows` (`farm_id`,`internal_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `cows_farm_current_tag_unique` ON `cows` (`farm_id`,`current_tag_number`);--> statement-breakpoint
CREATE TABLE `farm_locations` (
	`id` text PRIMARY KEY NOT NULL,
	`farm_id` text NOT NULL,
	`name` text NOT NULL,
	`code` text,
	`description` text,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`farm_id`) REFERENCES `farms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `farm_locations_farm_name_unique` ON `farm_locations` (`farm_id`,`name`);