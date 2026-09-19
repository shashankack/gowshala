import { sql } from "drizzle-orm";
import { index, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { cows } from "./cows";
import { farms } from "./farms";
import { users } from "./users";

export const milkSessions = sqliteTable(
  "milk_sessions",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    farmDate: text("farm_date").notNull(),
    shift: text("shift").notNull(), // MORNING | EVENING | CUSTOM
    status: text("status").notNull().default("OPEN"), // OPEN | COMPLETED
    startedAt: text("started_at").notNull(),
    completedAt: text("completed_at"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("milk_sessions_farm_date_idx").on(table.farmId, table.farmDate),
    uniqueIndex("milk_sessions_farm_date_shift_unique").on(table.farmId, table.farmDate, table.shift),
  ],
);

export const milkEntries = sqliteTable(
  "milk_entries",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => milkSessions.id),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    cowId: text("cow_id")
      .notNull()
      .references(() => cows.id),
    litres: real("litres").notNull(),
    enteredBy: text("entered_by")
      .notNull()
      .references(() => users.id),
    recordedAt: text("recorded_at").notNull(),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("milk_entries_session_cow_unique").on(table.sessionId, table.cowId),
    index("milk_entries_session_idx").on(table.sessionId),
    index("milk_entries_cow_idx").on(table.cowId),
  ],
);
