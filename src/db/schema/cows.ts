import { sql } from "drizzle-orm";
import { integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { farms } from "./farms";
import { farmLocations } from "./locations";

export const cows = sqliteTable(
  "cows",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    internalCode: text("internal_code").notNull(),
    currentTagNumber: text("current_tag_number"),
    name: text("name").notNull(),
    breed: text("breed"),
    gender: text("gender").notNull().default("FEMALE"),
    dateOfBirth: text("date_of_birth"),
    approximateAgeYears: integer("approximate_age_years"),
    acquisitionDate: text("acquisition_date"),
    status: text("status").notNull().default("ACTIVE"),
    photoKey: text("photo_key"),
    locationId: text("location_id").references(() => farmLocations.id),
    notes: text("notes"),
    lactationStatus: text("lactation_status"),
    lactationNumber: integer("lactation_number"),
    lastCalvingDate: text("last_calving_date"),
    pregnancyStatus: text("pregnancy_status"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("cows_farm_internal_code_unique").on(table.farmId, table.internalCode),
    uniqueIndex("cows_farm_current_tag_unique").on(table.farmId, table.currentTagNumber),
  ],
);

export const cowTagHistory = sqliteTable(
  "cow_tag_history",
  {
    id: text("id").primaryKey(),
    cowId: text("cow_id")
      .notNull()
      .references(() => cows.id),
    tagNumber: text("tag_number").notNull(),
    activeFrom: text("active_from")
      .notNull()
      .default(sql`(datetime('now'))`),
    activeTo: text("active_to"),
    isCurrent: integer("is_current", { mode: "boolean" }).notNull().default(true),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("cow_tag_history_current_tag_unique").on(table.tagNumber).where(sql`${table.isCurrent} = 1`),
    uniqueIndex("cow_tag_history_one_current_per_cow")
      .on(table.cowId)
      .where(sql`${table.isCurrent} = 1`),
  ],
);

export const cowGroups = sqliteTable(
  "cow_groups",
  {
    id: text("id").primaryKey(),
    farmId: text("farm_id")
      .notNull()
      .references(() => farms.id),
    name: text("name").notNull(),
    code: text("code"),
    description: text("description"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("cow_groups_farm_name_unique").on(table.farmId, table.name)],
);

export const cowGroupMembers = sqliteTable(
  "cow_group_members",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => cowGroups.id),
    cowId: text("cow_id")
      .notNull()
      .references(() => cows.id),
    addedAt: text("added_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [primaryKey({ columns: [table.groupId, table.cowId] })],
);
