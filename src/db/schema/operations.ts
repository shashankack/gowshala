import { sql } from "drizzle-orm";
import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { cows } from "./cows";
import { farms } from "./farms";
import { taskInstances } from "./tasks";
import { users } from "./users";

export const taskWorkerNotes = sqliteTable(
  "task_worker_notes",
  {
    id: text("id").primaryKey(),
    taskInstanceId: text("task_instance_id")
      .notNull()
      .references(() => taskInstances.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("task_worker_notes_task_idx").on(table.taskInstanceId)],
);

export const problems = sqliteTable(
  "problems",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id),
    type: text("type").notNull(),
    status: text("status").notNull().default("OPEN"),
    locationText: text("location_text"),
    note: text("note"),
    cowId: text("cow_id").references(() => cows.id),
    photoKey: text("photo_key"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    resolvedAt: text("resolved_at"),
    resolvedBy: text("resolved_by").references(() => users.id),
  },
  (table) => [
    index("problems_status_idx").on(table.status),
    index("problems_reporter_idx").on(table.reporterId),
  ],
);

export const cowMedicalRecords = sqliteTable(
  "cow_medical_records",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    cowId: text("cow_id")
      .notNull()
      .references(() => cows.id),
    kind: text("kind").notNull(),
    status: text("status").notNull().default("OPEN"),
    note: text("note"),
    photoKey: text("photo_key"),
    recordedAt: text("recorded_at").notNull(),
    recordedBy: text("recorded_by")
      .notNull()
      .references(() => users.id),
    resolvedAt: text("resolved_at"),
    resolvedBy: text("resolved_by").references(() => users.id),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("cow_medical_cow_idx").on(table.cowId)],
);
