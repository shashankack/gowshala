import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { farms } from "./farms";
import { users } from "./users";

export const expenseCategories = sqliteTable(
  "expense_categories",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    code: text("code").notNull(),
    name: text("name").notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("expense_categories_farm_code_unique").on(table.farmId, table.code)],
);

/** Admin-defined expense options employees can pick (especially in select-only mode). */
export const expensePresets = sqliteTable(
  "expense_presets",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    categoryId: text("category_id")
      .notNull()
      .references(() => expenseCategories.id),
    name: text("name").notNull(),
    description: text("description").notNull(),
    amount: real("amount").notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("expense_presets_farm_active_idx").on(table.farmId, table.isActive),
    index("expense_presets_category_idx").on(table.categoryId),
  ],
);

export const expenses = sqliteTable(
  "expenses",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    categoryId: text("category_id")
      .notNull()
      .references(() => expenseCategories.id),
    presetId: text("preset_id").references(() => expensePresets.id),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => users.id),
    amount: real("amount").notNull(),
    expenseDate: text("expense_date").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("SUBMITTED"),
    decidedBy: text("decided_by").references(() => users.id),
    decidedAt: text("decided_at"),
    decisionNote: text("decision_note"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("expenses_farm_status_idx").on(table.farmId, table.status),
    index("expenses_submitted_by_idx").on(table.submittedBy),
  ],
);

export const requestTypes = sqliteTable(
  "request_types",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    code: text("code").notNull(),
    name: text("name").notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("request_types_farm_code_unique").on(table.farmId, table.code)],
);

export const employeeRequests = sqliteTable(
  "employee_requests",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    typeId: text("type_id")
      .notNull()
      .references(() => requestTypes.id),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    amount: real("amount"),
    priority: text("priority").notNull().default("NORMAL"),
    status: text("status").notNull().default("SUBMITTED"),
    decidedBy: text("decided_by").references(() => users.id),
    decidedAt: text("decided_at"),
    decisionNote: text("decision_note"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("employee_requests_farm_status_idx").on(table.farmId, table.status),
    index("employee_requests_submitted_by_idx").on(table.submittedBy),
  ],
);
