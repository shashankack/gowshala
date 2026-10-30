import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const farms = sqliteTable("farms", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  /** When false, employees may only submit expenses from admin-defined presets. */
  expenseCustomAllowed: integer("expense_custom_allowed", { mode: "boolean" })
    .notNull()
    .default(true),
  milkRatePerLitre: real("milk_rate_per_litre").notNull().default(50),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});
