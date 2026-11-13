CREATE TABLE `counters` (
	`name` text PRIMARY KEY NOT NULL,
	`last_value` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "counter_nonnegative" CHECK("counters"."last_value" >= 0)
);
--> statement-breakpoint
CREATE TABLE `families` (
	`id` integer PRIMARY KEY NOT NULL,
	`manufacturer_id` integer NOT NULL,
	`name` text NOT NULL,
	FOREIGN KEY (`manufacturer_id`) REFERENCES `manufacturers`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "family_name_required" CHECK(length(trim("families"."name")) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `families_manufacturer_name_unique` ON `families` (`manufacturer_id`,casefold("name"));--> statement-breakpoint
CREATE TABLE `filaments` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`family_id` integer NOT NULL,
	`material_id` integer NOT NULL,
	`finish_id` integer NOT NULL,
	`color_name` text NOT NULL,
	`hex_color` text NOT NULL,
	`external_id` text,
	`available` integer DEFAULT true NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`material_id`) REFERENCES `materials`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`finish_id`) REFERENCES `finishes`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "filament_name_required" CHECK(length(trim("filaments"."color_name")) > 0),
	CONSTRAINT "hex_format" CHECK(length("filaments"."hex_color") = 7 AND substr("filaments"."hex_color", 1, 1) = '#' AND substr("filaments"."hex_color", 2) NOT GLOB '*[^0-9A-F]*'),
	CONSTRAINT "availability_boolean" CHECK("filaments"."available" IN (0,1)),
	CONSTRAINT "code_format" CHECK(substr("filaments"."code",1,4) = 'FIL-' AND length("filaments"."code") >= 7 AND substr("filaments"."code",5) NOT GLOB '*[^0-9]*' AND cast(substr("filaments"."code",5) AS INTEGER) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `filaments_code_unique` ON `filaments` (`code`);--> statement-breakpoint
CREATE INDEX `filaments_family_idx` ON `filaments` (`family_id`);--> statement-breakpoint
CREATE INDEX `filaments_material_idx` ON `filaments` (`material_id`);--> statement-breakpoint
CREATE INDEX `filaments_finish_idx` ON `filaments` (`finish_id`);--> statement-breakpoint
CREATE INDEX `filaments_created_idx` ON `filaments` (`created_at`);--> statement-breakpoint
CREATE TABLE `finishes` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	CONSTRAINT "finish_name_required" CHECK(length(trim("finishes"."name")) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `finishes_name_unique` ON `finishes` (casefold("name"));--> statement-breakpoint
CREATE TABLE `manufacturers` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	CONSTRAINT "manufacturer_name_required" CHECK(length(trim("manufacturers"."name")) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `manufacturers_name_unique` ON `manufacturers` (casefold("name"));--> statement-breakpoint
CREATE TABLE `materials` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	CONSTRAINT "material_name_required" CHECK(length(trim("materials"."name")) > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `materials_name_unique` ON `materials` (casefold("name"));