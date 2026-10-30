import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { farms } from "./farms";
import { users } from "./users";

export const fodderItems = sqliteTable(
  "fodder_items",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    name: text("name").notNull(),
    quantity: real("quantity").notNull().default(0),
    unit: text("unit").notNull().default("kg"),
    daysLeft: integer("days_left").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("fodder_items_farm_idx").on(table.farmId)],
);

export const milkBuyers = sqliteTable(
  "milk_buyers",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    name: text("name").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("milk_buyers_farm_name_unique").on(table.farmId, table.name)],
);

export const milkLedgerEntries = sqliteTable(
  "milk_ledger_entries",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    buyerId: text("buyer_id")
      .notNull()
      .references(() => milkBuyers.id),
    kind: text("kind").notNull(),
    litres: real("litres").notNull().default(0),
    rate: real("rate").notNull().default(0),
    amount: real("amount").notNull(),
    note: text("note"),
    recordedBy: text("recorded_by").references(() => users.id),
    recordedAt: text("recorded_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("milk_ledger_buyer_idx").on(table.buyerId),
    index("milk_ledger_farm_idx").on(table.farmId, table.recordedAt),
  ],
);
