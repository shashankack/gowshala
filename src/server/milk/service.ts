import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { cows, milkEntries, milkSessions, users } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { type MilkShift, suggestMilkShift } from "@/lib/constants/milk";
import { addFarmDays, farmDateKey, toFarmParts } from "@/lib/formatting/farm-time";
import { writeAuditLog } from "@/server/audit/service";

const MAX_LITRES = 80;

function assertLitres(litres: number) {
  if (!Number.isFinite(litres) || litres <= 0 || litres > MAX_LITRES) {
    throw new Error("errors.milk.invalidLitres");
  }
  return Math.round(litres * 100) / 100;
}

export async function listMilkSessionsForDate(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const sessions = await db
    .select({
      id: milkSessions.id,
      farmDate: milkSessions.farmDate,
      shift: milkSessions.shift,
      status: milkSessions.status,
      startedAt: milkSessions.startedAt,
      completedAt: milkSessions.completedAt,
      createdBy: milkSessions.createdBy,
      createdByName: users.displayName,
      notes: milkSessions.notes,
    })
    .from(milkSessions)
    .innerJoin(users, eq(milkSessions.createdBy, users.id))
    .where(and(eq(milkSessions.farmId, farmId), eq(milkSessions.farmDate, dateKey)))
    .orderBy(asc(milkSessions.startedAt))
    .all();

  if (sessions.length === 0) return [];

  const totals = await db
    .select({
      sessionId: milkEntries.sessionId,
      entryCount: sql<number>`count(*)`.mapWith(Number),
      totalLitres: sql<number>`coalesce(sum(${milkEntries.litres}), 0)`.mapWith(Number),
    })
    .from(milkEntries)
    .where(inArray(milkEntries.sessionId, sessions.map((s) => s.id)))
    .groupBy(milkEntries.sessionId)
    .all();

  const bySession = new Map(totals.map((row) => [row.sessionId, row]));
  return sessions.map((session) => {
    const stats = bySession.get(session.id);
    return {
      ...session,
      entryCount: stats?.entryCount ?? 0,
      totalLitres: stats?.totalLitres ?? 0,
    };
  });
}

export async function getMilkSession(sessionId: string) {
  const db = getDb();
  return db.select().from(milkSessions).where(eq(milkSessions.id, sessionId)).get();
}

export async function openMilkSession(input: {
  userId: string;
  shift?: MilkShift;
  farmDate?: string;
  notes?: string;
  farmId?: string;
}) {
  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const farmDate = input.farmDate ?? farmDateKey();
  const shift = input.shift ?? suggestMilkShift(toFarmParts().hour);

  const existing = await db
    .select()
    .from(milkSessions)
    .where(
      and(
        eq(milkSessions.farmId, farmId),
        eq(milkSessions.farmDate, farmDate),
        eq(milkSessions.shift, shift),
      ),
    )
    .get();
  if (existing) {
    if (existing.status === "COMPLETED") {
      throw new Error("errors.milk.sessionAlreadyCompleted");
    }
    return existing;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(milkSessions).values({
    id,
    farmId,
    farmDate,
    shift,
    status: "OPEN",
    startedAt: now,
    createdBy: input.userId,
    notes: input.notes?.trim() || null,
    createdAt: now,
    updatedAt: now,
  });

  return db.select().from(milkSessions).where(eq(milkSessions.id, id)).get();
}

export async function completeMilkSession(sessionId: string) {
  const db = getDb();
  const session = await getMilkSession(sessionId);
  if (!session) throw new Error("errors.milk.sessionNotFound");
  if (session.status === "COMPLETED") return session;

  const now = new Date().toISOString();
  await db
    .update(milkSessions)
    .set({ status: "COMPLETED", completedAt: now, updatedAt: now })
    .where(eq(milkSessions.id, sessionId));

  return db.select().from(milkSessions).where(eq(milkSessions.id, sessionId)).get();
}

export async function reopenMilkSession(sessionId: string, actorId?: string) {
  const db = getDb();
  const session = await getMilkSession(sessionId);
  if (!session) throw new Error("errors.milk.sessionNotFound");

  const now = new Date().toISOString();
  await db
    .update(milkSessions)
    .set({ status: "OPEN", completedAt: null, updatedAt: now })
    .where(eq(milkSessions.id, sessionId));

  await writeAuditLog({
    farmId: session.farmId,
    actorId: actorId ?? null,
    event: "milk.session_reopened",
    entityType: "milk_session",
    entityId: sessionId,
    before: { status: session.status },
    after: { status: "OPEN" },
  });

  return db.select().from(milkSessions).where(eq(milkSessions.id, sessionId)).get();
}

/** Lactating/active cows + any existing entry for the session. */
export async function listSessionCowBoard(sessionId: string) {
  const session = await getMilkSession(sessionId);
  if (!session) throw new Error("errors.milk.sessionNotFound");

  const db = getDb();
  const herd = await db
    .select({
      id: cows.id,
      name: cows.name,
      internalCode: cows.internalCode,
      currentTagNumber: cows.currentTagNumber,
      lactationStatus: cows.lactationStatus,
      status: cows.status,
    })
    .from(cows)
    .where(and(eq(cows.farmId, session.farmId), eq(cows.status, "ACTIVE")))
    .orderBy(asc(cows.internalCode))
    .all();

  const entries = await db
    .select({
      id: milkEntries.id,
      cowId: milkEntries.cowId,
      litres: milkEntries.litres,
      notes: milkEntries.notes,
      recordedAt: milkEntries.recordedAt,
      enteredByName: users.displayName,
    })
    .from(milkEntries)
    .innerJoin(users, eq(milkEntries.enteredBy, users.id))
    .where(eq(milkEntries.sessionId, sessionId))
    .all();

  const entryByCow = new Map(entries.map((e) => [e.cowId, e]));

  const board = herd
    .filter((cow) => cow.lactationStatus !== "DRY")
    .map((cow) => ({
      ...cow,
      entry: entryByCow.get(cow.id) ?? null,
    }));

  const recorded = board.filter((row) => row.entry).length;
  const totalLitres = board.reduce((sum, row) => sum + (row.entry?.litres ?? 0), 0);

  return {
    session,
    board,
    recorded,
    pending: board.length - recorded,
    totalLitres,
  };
}

export async function upsertMilkEntry(input: {
  sessionId: string;
  cowId: string;
  litres: number;
  userId: string;
  notes?: string;
}) {
  const litres = assertLitres(input.litres);
  const session = await getMilkSession(input.sessionId);
  if (!session) throw new Error("errors.milk.sessionNotFound");
  if (session.status !== "OPEN") throw new Error("errors.milk.sessionClosed");

  const db = getDb();
  const cow = await db.select().from(cows).where(eq(cows.id, input.cowId)).get();
  if (!cow || cow.farmId !== session.farmId) throw new Error("errors.milk.cowNotFound");
  if (cow.status !== "ACTIVE") throw new Error("errors.milk.cowInactive");

  const now = new Date().toISOString();
  const existing = await db
    .select()
    .from(milkEntries)
    .where(and(eq(milkEntries.sessionId, input.sessionId), eq(milkEntries.cowId, input.cowId)))
    .get();

  if (existing) {
    await db
      .update(milkEntries)
      .set({
        litres,
        enteredBy: input.userId,
        recordedAt: now,
        notes: input.notes?.trim() || null,
        updatedAt: now,
      })
      .where(eq(milkEntries.id, existing.id));
    const updated = await db.select().from(milkEntries).where(eq(milkEntries.id, existing.id)).get();
    await writeAuditLog({
      farmId: session.farmId,
      actorId: input.userId,
      event: "milk.entry_corrected",
      entityType: "milk_entry",
      entityId: existing.id,
      before: { litres: existing.litres, cowId: existing.cowId },
      after: { litres, cowId: input.cowId, notes: input.notes?.trim() || null },
      metadata: { sessionId: input.sessionId },
    });
    return updated;
  }

  const id = crypto.randomUUID();
  await db.insert(milkEntries).values({
    id,
    sessionId: input.sessionId,
    farmId: session.farmId,
    cowId: input.cowId,
    litres,
    enteredBy: input.userId,
    recordedAt: now,
    notes: input.notes?.trim() || null,
    createdAt: now,
    updatedAt: now,
  });
  const created = await db.select().from(milkEntries).where(eq(milkEntries.id, id)).get();
  await writeAuditLog({
    farmId: session.farmId,
    actorId: input.userId,
    event: "milk.entry_created",
    entityType: "milk_entry",
    entityId: id,
    after: { litres, cowId: input.cowId, notes: input.notes?.trim() || null },
    metadata: { sessionId: input.sessionId },
  });
  return created;
}

export async function getFarmMilkDaySummary(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  const sessions = await listMilkSessionsForDate(dateKey, farmId);
  const morning = sessions.find((s) => s.shift === "MORNING");
  const evening = sessions.find((s) => s.shift === "EVENING");
  const custom = sessions.filter((s) => s.shift === "CUSTOM");
  const dailyTotal = sessions.reduce((sum, s) => sum + s.totalLitres, 0);
  return { dateKey, sessions, morning, evening, custom, dailyTotal };
}

/** Last N farm days of total litres, inclusive of `endKey`. */
export async function getFarmMilkTrend(days = 7, farmId = DEFAULT_FARM_ID, endKey = farmDateKey()) {
  const start = addFarmDays(endKey, -(days - 1));
  const db = getDb();

  const rows = await db
    .select({
      farmDate: milkSessions.farmDate,
      totalLitres: sql<number>`coalesce(sum(${milkEntries.litres}), 0)`.mapWith(Number),
    })
    .from(milkSessions)
    .leftJoin(milkEntries, eq(milkEntries.sessionId, milkSessions.id))
    .where(
      and(
        eq(milkSessions.farmId, farmId),
        gte(milkSessions.farmDate, start),
        lte(milkSessions.farmDate, endKey),
      ),
    )
    .groupBy(milkSessions.farmDate)
    .orderBy(asc(milkSessions.farmDate))
    .all();

  const byDate = new Map(rows.map((r) => [r.farmDate, r.totalLitres]));
  const trend: { dateKey: string; totalLitres: number }[] = [];
  for (let i = 0; i < days; i++) {
    const key = addFarmDays(start, i);
    trend.push({ dateKey: key, totalLitres: byDate.get(key) ?? 0 });
  }
  return trend;
}

export async function listOpenMilkSessions(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(milkSessions)
    .where(and(eq(milkSessions.farmId, farmId), eq(milkSessions.status, "OPEN")))
    .orderBy(desc(milkSessions.startedAt))
    .all();
}
