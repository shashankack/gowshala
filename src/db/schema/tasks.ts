import { sql } from "drizzle-orm";
import { integer, index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { farms } from "./farms";
import { farmLocations } from "./locations";
import { users } from "./users";

export const taskCategories = sqliteTable(
  "task_categories",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    code: text("code").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("task_categories_farm_code_unique").on(table.farmId, table.code)],
);

export const taskTemplates = sqliteTable("task_templates", {
  id: text("id").primaryKey(),
  farmId: text("farm_id")
    .notNull()
    .references(() => farms.id),
  categoryId: text("category_id")
    .notNull()
    .references(() => taskCategories.id),
  name: text("name").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  /** Rolling generate window while active: today + (weeks * 7) days. */
  horizonWeeks: integer("horizon_weeks").notNull().default(1),
  currentVersionId: text("current_version_id"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

/** Immutable snapshot used by generated task instances. */
export const taskTemplateVersions = sqliteTable("task_template_versions", {
  id: text("id").primaryKey(),
  templateId: text("template_id")
    .notNull()
    .references(() => taskTemplates.id),
  versionNumber: integer("version_number").notNull(),
  name: text("name").notNull(),
  categoryId: text("category_id").notNull(),
  categoryName: text("category_name").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  scopeType: text("scope_type").notNull().default("GENERAL"),
  scopeId: text("scope_id"),
  assigneeType: text("assignee_type").notNull().default("USER"),
  assigneeId: text("assignee_id"),
  proofType: text("proof_type").notNull().default("NONE"),
  proofMinSeconds: integer("proof_min_seconds").notNull().default(5),
  proofMaxSeconds: integer("proof_max_seconds").notNull().default(10),
  quantityRequired: integer("quantity_required", { mode: "boolean" }).notNull().default(false),
  quantityUnit: text("quantity_unit"),
  notesRequired: integer("notes_required", { mode: "boolean" }).notNull().default(false),
  locationRequired: integer("location_required", { mode: "boolean" }).notNull().default(false),
  cowRequired: integer("cow_required", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const taskScheduleRules = sqliteTable("task_schedule_rules", {
  id: text("id").primaryKey(),
  templateId: text("template_id")
    .notNull()
    .references(() => taskTemplates.id),
  scheduleType: text("schedule_type").notNull(),
  /** HH:mm in farm timezone */
  windowStart: text("window_start"),
  /** HH:mm in farm timezone */
  windowEnd: text("window_end"),
  /** For EVERY_N_DAYS */
  intervalDays: integer("interval_days"),
  /** JSON array of weekday numbers 0=Sun..6=Sat for WEEKDAYS */
  weekdaysJson: text("weekdays_json"),
  /** ISO date YYYY-MM-DD in farm timezone */
  startDate: text("start_date"),
  endDate: text("end_date"),
  /** Grace minutes after window end before OVERDUE */
  graceMinutes: integer("grace_minutes").notNull().default(15),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const taskInstances = sqliteTable(
  "task_instances",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    templateId: text("template_id")
      .notNull()
      .references(() => taskTemplates.id),
    templateVersionId: text("template_version_id")
      .notNull()
      .references(() => taskTemplateVersions.id),
    scheduleRuleId: text("schedule_rule_id")
      .notNull()
      .references(() => taskScheduleRules.id),
    occurrenceKey: text("occurrence_key").notNull(),
    /** Snapshot fields for history */
    name: text("name").notNull(),
    instructions: text("instructions"),
    categoryName: text("category_name").notNull(),
    proofType: text("proof_type").notNull().default("NONE"),
    proofMinSeconds: integer("proof_min_seconds").notNull().default(5),
    proofMaxSeconds: integer("proof_max_seconds").notNull().default(10),
    quantityRequired: integer("quantity_required", { mode: "boolean" }).notNull().default(false),
    quantityUnit: text("quantity_unit"),
    status: text("status").notNull().default("SCHEDULED"),
    dueStartAt: text("due_start_at").notNull(),
    dueEndAt: text("due_end_at").notNull(),
    graceUntilAt: text("grace_until_at").notNull(),
    locationId: text("location_id").references(() => farmLocations.id),
    scopeType: text("scope_type").notNull().default("GENERAL"),
    scopeId: text("scope_id"),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("task_instances_occurrence_unique").on(table.occurrenceKey)],
);

export const taskAssignments = sqliteTable(
  "task_assignments",
  {
    id: text("id").primaryKey(),
    taskInstanceId: text("task_instance_id")
      .notNull()
      .references(() => taskInstances.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    assignedAt: text("assigned_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("task_assignments_instance_user_unique").on(table.taskInstanceId, table.userId),
  ],
);

export const taskProofs = sqliteTable(
  "task_proofs",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    taskInstanceId: text("task_instance_id")
      .notNull()
      .references(() => taskInstances.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    status: text("status").notNull().default("PENDING"),
    serverStartedAt: text("server_started_at").notNull(),
    serverReceivedAt: text("server_received_at"),
    deviceCapturedAt: text("device_captured_at"),
    durationSeconds: integer("duration_seconds"),
    mimeType: text("mime_type"),
    sizeBytes: integer("size_bytes"),
    contentHash: text("content_hash"),
    r2ObjectKey: text("r2_object_key"),
    /** PRIMARY keeps older single-video tasks working. BEFORE and AFTER are the worker pair. */
    phase: text("phase").notNull().default("PRIMARY"),
    userAgent: text("user_agent"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("task_proofs_task_instance_idx").on(table.taskInstanceId),
    index("task_proofs_user_idx").on(table.userId),
  ],
);
