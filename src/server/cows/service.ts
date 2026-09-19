import { and, asc, eq, ne } from "drizzle-orm";

import { getDb } from "@/db/client";
import { cowGroupMembers, cowGroups, cows, cowTagHistory, farmLocations } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { writeAuditLog } from "@/server/audit/service";

export async function listCows(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: cows.id,
      internalCode: cows.internalCode,
      currentTagNumber: cows.currentTagNumber,
      name: cows.name,
      breed: cows.breed,
      gender: cows.gender,
      status: cows.status,
      locationId: cows.locationId,
      locationName: farmLocations.name,
      lactationStatus: cows.lactationStatus,
      pregnancyStatus: cows.pregnancyStatus,
    })
    .from(cows)
    .leftJoin(farmLocations, eq(cows.locationId, farmLocations.id))
    .where(eq(cows.farmId, farmId))
    .orderBy(asc(cows.internalCode))
    .all();
}

export async function getCow(id: string) {
  const db = getDb();
  return db.select().from(cows).where(eq(cows.id, id)).get();
}

export async function listTagHistory(cowId: string) {
  const db = getDb();
  return db
    .select()
    .from(cowTagHistory)
    .where(eq(cowTagHistory.cowId, cowId))
    .orderBy(asc(cowTagHistory.activeFrom))
    .all();
}

async function assertTagAvailable(tagNumber: string, excludeCowId?: string) {
  const db = getDb();
  const existing = await db
    .select({ id: cows.id })
    .from(cows)
    .where(
      excludeCowId
        ? and(eq(cows.currentTagNumber, tagNumber), ne(cows.id, excludeCowId))
        : eq(cows.currentTagNumber, tagNumber),
    )
    .get();
  if (existing) {
    throw new Error(`Tag ${tagNumber} is already assigned to another cow`);
  }
}

export async function createCow(input: {
  internalCode: string;
  name: string;
  tagNumber?: string;
  breed?: string;
  gender?: string;
  dateOfBirth?: string;
  approximateAgeYears?: number;
  acquisitionDate?: string;
  locationId?: string;
  notes?: string;
  lactationStatus?: string;
  lactationNumber?: number;
  lastCalvingDate?: string;
  pregnancyStatus?: string;
  groupId?: string;
  farmId?: string;
  actorId?: string;
}) {
  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const id = crypto.randomUUID();
  const tag = input.tagNumber?.trim() || null;

  if (tag) await assertTagAvailable(tag);

  const now = new Date().toISOString();

  await db.insert(cows).values({
    id,
    farmId,
    internalCode: input.internalCode.trim().toUpperCase(),
    currentTagNumber: tag,
    name: input.name.trim(),
    breed: input.breed?.trim() || null,
    gender: input.gender ?? "FEMALE",
    dateOfBirth: input.dateOfBirth || null,
    approximateAgeYears: input.approximateAgeYears ?? null,
    acquisitionDate: input.acquisitionDate || null,
    locationId: input.locationId || null,
    notes: input.notes?.trim() || null,
    lactationStatus: input.lactationStatus || null,
    lactationNumber: input.lactationNumber ?? null,
    lastCalvingDate: input.lastCalvingDate || null,
    pregnancyStatus: input.pregnancyStatus || null,
    status: "ACTIVE",
  });

  if (tag) {
    await db.insert(cowTagHistory).values({
      id: crypto.randomUUID(),
      cowId: id,
      tagNumber: tag,
      activeFrom: now,
      isCurrent: true,
    });
  }

  if (input.groupId) {
    await db.insert(cowGroupMembers).values({
      groupId: input.groupId,
      cowId: id,
    });
  }

  await writeAuditLog({
    farmId,
    actorId: input.actorId ?? null,
    event: "cow.created",
    entityType: "cow",
    entityId: id,
    after: {
      internalCode: input.internalCode.trim().toUpperCase(),
      name: input.name.trim(),
      tagNumber: tag,
    },
  });

  return id;
}

export async function updateCow(
  id: string,
  input: {
    name?: string;
    breed?: string;
    gender?: string;
    status?: string;
    locationId?: string | null;
    notes?: string;
    lactationStatus?: string | null;
    lactationNumber?: number | null;
    lastCalvingDate?: string | null;
    pregnancyStatus?: string | null;
    dateOfBirth?: string | null;
    approximateAgeYears?: number | null;
  },
) {
  const db = getDb();
  await db
    .update(cows)
    .set({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.breed !== undefined ? { breed: input.breed.trim() || null } : {}),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.locationId !== undefined ? { locationId: input.locationId } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
      ...(input.lactationStatus !== undefined ? { lactationStatus: input.lactationStatus } : {}),
      ...(input.lactationNumber !== undefined ? { lactationNumber: input.lactationNumber } : {}),
      ...(input.lastCalvingDate !== undefined ? { lastCalvingDate: input.lastCalvingDate } : {}),
      ...(input.pregnancyStatus !== undefined ? { pregnancyStatus: input.pregnancyStatus } : {}),
      ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth } : {}),
      ...(input.approximateAgeYears !== undefined
        ? { approximateAgeYears: input.approximateAgeYears }
        : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(cows.id, id));
}

export async function changeCowTag(
  cowId: string,
  newTagNumber: string,
  notes?: string,
  actorId?: string,
) {
  const tag = newTagNumber.trim();
  if (!tag) throw new Error("Tag number is required");

  await assertTagAvailable(tag, cowId);

  const db = getDb();
  const cow = await db.select().from(cows).where(eq(cows.id, cowId)).get();
  if (!cow) throw new Error("Cow not found");

  const now = new Date().toISOString();
  const previousTag = cow.currentTagNumber;

  await db
    .update(cowTagHistory)
    .set({ isCurrent: false, activeTo: now })
    .where(and(eq(cowTagHistory.cowId, cowId), eq(cowTagHistory.isCurrent, true)));

  await db.insert(cowTagHistory).values({
    id: crypto.randomUUID(),
    cowId,
    tagNumber: tag,
    activeFrom: now,
    isCurrent: true,
    notes: notes?.trim() || null,
  });

  await db
    .update(cows)
    .set({ currentTagNumber: tag, updatedAt: now })
    .where(eq(cows.id, cowId));

  await writeAuditLog({
    farmId: cow.farmId,
    actorId: actorId ?? null,
    event: "cow.tag_changed",
    entityType: "cow",
    entityId: cowId,
    before: { tagNumber: previousTag },
    after: { tagNumber: tag, notes: notes?.trim() || null },
  });
}

export async function listCowGroups(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(cowGroups)
    .where(eq(cowGroups.farmId, farmId))
    .orderBy(asc(cowGroups.name))
    .all();
}

export async function createCowGroup(input: {
  name: string;
  code?: string;
  description?: string;
  farmId?: string;
}) {
  const db = getDb();
  const id = crypto.randomUUID();
  await db.insert(cowGroups).values({
    id,
    farmId: input.farmId ?? DEFAULT_FARM_ID,
    name: input.name.trim(),
    code: input.code?.trim() || null,
    description: input.description?.trim() || null,
  });
  return id;
}

export async function addCowToGroup(groupId: string, cowId: string) {
  const db = getDb();
  await db.insert(cowGroupMembers).values({ groupId, cowId }).onConflictDoNothing();
}

export async function removeCowFromGroup(groupId: string, cowId: string) {
  const db = getDb();
  await db
    .delete(cowGroupMembers)
    .where(and(eq(cowGroupMembers.groupId, groupId), eq(cowGroupMembers.cowId, cowId)));
}
