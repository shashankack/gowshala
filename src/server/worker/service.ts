import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { cows, farmLocations } from "@/db/schema";
import { cowMedicalRecords, problems, taskWorkerNotes } from "@/db/schema/operations";
import {
  taskAssignments,
  taskInstances,
  taskProofs,
  taskScheduleRules,
  taskTemplates,
  taskTemplateVersions,
} from "@/db/schema/tasks";
import { milkEntries, milkSessions } from "@/db/schema/milk";
import { users } from "@/db/schema/users";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { herdKind, scheduleBucket, type HerdKind, type ScheduleBucket } from "@/lib/constants/worker";
import { farmDateKey, farmLocalToUtc, listFarmDateKeys, toFarmParts } from "@/lib/formatting/farm-time";
import { writeAuditLog } from "@/server/audit/service";
import { openMilkSession, upsertMilkEntry } from "@/server/milk/service";
import { ensureUpcomingTasks, reconcileOverdue } from "@/server/tasks/service";
import { buildFarmObjectKey, getR2 } from "@/server/storage/r2";

const DONE = new Set(["COMPLETED", "VERIFIED", "SUBMITTED"]);

export type WorkerTask = {
  id: string;
  templateId: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  graceUntilAt: string;
  proofType: string;
  proofMinSeconds: number;
  proofMaxSeconds: number;
  quantityRequired: boolean;
  quantityUnit: string | null;
  locationName: string | null;
  scheduleType: string;
  intervalDays: number | null;
  bucket: ScheduleBucket;
  beforeProofId: string | null;
  afterProofId: string | null;
  primaryProofId: string | null;
  note: string | null;
};

export type WorkerCatalogItem = {
  templateId: string;
  taskId: string | null;
  name: string;
  categoryName: string;
  locationName: string | null;
  timeLabel: string | null;
  bucket: ScheduleBucket;
  done: boolean;
};

function inFarmDay(iso: string, dateKey: string) {
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(listFarmDateKeys(dateKey, 1)[1]!, "00:00").toISOString();
  return iso >= start && iso < endExclusive;
}

async function attachProofsAndNotes(tasks: Omit<WorkerTask, "beforeProofId" | "afterProofId" | "primaryProofId" | "note" | "bucket">[], userId: string): Promise<WorkerTask[]> {
  if (tasks.length === 0) return [];
  const db = getDb();
  const ids = tasks.map((task) => task.id);
  const [proofRows, noteRows] = await Promise.all([
    db
      .select({
        id: taskProofs.id,
        taskInstanceId: taskProofs.taskInstanceId,
        phase: taskProofs.phase,
      })
      .from(taskProofs)
      .where(
        and(
          inArray(taskProofs.taskInstanceId, ids),
          eq(taskProofs.userId, userId),
          eq(taskProofs.status, "CONFIRMED"),
        ),
      )
      .all(),
    db
      .select()
      .from(taskWorkerNotes)
      .where(and(inArray(taskWorkerNotes.taskInstanceId, ids), eq(taskWorkerNotes.userId, userId)))
      .orderBy(desc(taskWorkerNotes.createdAt))
      .all(),
  ]);

  return tasks.map((task) => {
    const proofs = proofRows.filter((row) => row.taskInstanceId === task.id);
    const note = noteRows.find((row) => row.taskInstanceId === task.id);
    return {
      ...task,
      bucket: scheduleBucket(task.scheduleType, task.intervalDays),
      beforeProofId: proofs.find((row) => row.phase === "BEFORE")?.id ?? null,
      afterProofId: proofs.find((row) => row.phase === "AFTER")?.id ?? null,
      primaryProofId: proofs.find((row) => row.phase === "PRIMARY")?.id ?? null,
      note: note?.body ?? null,
    };
  });
}

export async function listWorkerDay(userId: string, dateKey = farmDateKey()): Promise<WorkerTask[]> {
  await ensureUpcomingTasks();
  await reconcileOverdue();
  const db = getDb();
  const rows = await db
    .select({
      id: taskInstances.id,
      templateId: taskInstances.templateId,
      name: taskInstances.name,
      instructions: taskInstances.instructions,
      categoryName: taskInstances.categoryName,
      status: taskInstances.status,
      dueStartAt: taskInstances.dueStartAt,
      dueEndAt: taskInstances.dueEndAt,
      graceUntilAt: taskInstances.graceUntilAt,
      proofType: taskInstances.proofType,
      proofMinSeconds: taskInstances.proofMinSeconds,
      proofMaxSeconds: taskInstances.proofMaxSeconds,
      quantityRequired: taskInstances.quantityRequired,
      quantityUnit: taskInstances.quantityUnit,
      locationName: farmLocations.name,
      scheduleType: taskScheduleRules.scheduleType,
      intervalDays: taskScheduleRules.intervalDays,
    })
    .from(taskAssignments)
    .innerJoin(taskInstances, eq(taskAssignments.taskInstanceId, taskInstances.id))
    .leftJoin(farmLocations, eq(taskInstances.locationId, farmLocations.id))
    .leftJoin(taskScheduleRules, eq(taskInstances.scheduleRuleId, taskScheduleRules.id))
    .where(eq(taskAssignments.userId, userId))
    .orderBy(asc(taskInstances.dueStartAt))
    .all();

  const today = rows
    .filter((row) => inFarmDay(row.dueStartAt, dateKey))
    .map((row) => ({
      ...row,
      scheduleType: row.scheduleType ?? "DAILY",
      intervalDays: row.intervalDays ?? null,
    }));

  return attachProofsAndNotes(today, userId);
}

export async function getWorkerTask(userId: string, taskId: string) {
  const tasks = await listWorkerDay(userId);
  return tasks.find((task) => task.id === taskId) ?? null;
}

export async function listWorkerCatalog(userId: string): Promise<WorkerCatalogItem[]> {
  const today = await listWorkerDay(userId);
  const db = getDb();
  const [versions, assigned, locations] = await Promise.all([
    db
      .select({
        templateId: taskTemplates.id,
        name: taskTemplateVersions.name,
        categoryName: taskTemplateVersions.categoryName,
        assigneeId: taskTemplateVersions.assigneeId,
        scopeType: taskTemplateVersions.scopeType,
        scopeId: taskTemplateVersions.scopeId,
        scheduleType: taskScheduleRules.scheduleType,
        intervalDays: taskScheduleRules.intervalDays,
        windowStart: taskScheduleRules.windowStart,
      })
      .from(taskTemplates)
      .innerJoin(taskTemplateVersions, eq(taskTemplates.currentVersionId, taskTemplateVersions.id))
      .innerJoin(
        taskScheduleRules,
        and(eq(taskScheduleRules.templateId, taskTemplates.id), eq(taskScheduleRules.isActive, true)),
      )
      .where(eq(taskTemplates.isActive, true))
      .all(),
    db
      .select({ templateId: taskInstances.templateId })
      .from(taskAssignments)
      .innerJoin(taskInstances, eq(taskAssignments.taskInstanceId, taskInstances.id))
      .where(eq(taskAssignments.userId, userId))
      .all(),
    db.select({ id: farmLocations.id, name: farmLocations.name }).from(farmLocations).all(),
  ]);

  const locationById = new Map(locations.map((row) => [row.id, row.name]));
  const assignedIds = new Set(assigned.map((row) => row.templateId));
  const todayByTemplate = new Map(today.map((task) => [task.templateId, task]));

  const items: WorkerCatalogItem[] = [];
  const seen = new Set<string>();
  for (const version of versions) {
    if (seen.has(version.templateId)) continue;
    if (version.assigneeId !== userId && !assignedIds.has(version.templateId)) continue;
    seen.add(version.templateId);
    const live = todayByTemplate.get(version.templateId);
    const locationName =
      live?.locationName ??
      (version.scopeType === "LOCATION" && version.scopeId
        ? locationById.get(version.scopeId) ?? null
        : null);
    items.push({
      templateId: version.templateId,
      taskId: live?.id ?? null,
      name: live?.name ?? version.name,
      categoryName: live?.categoryName ?? version.categoryName,
      locationName,
      timeLabel: live?.dueStartAt ?? version.windowStart,
      bucket: scheduleBucket(version.scheduleType, version.intervalDays),
      done: live ? DONE.has(live.status) : false,
    });
  }

  for (const task of today) {
    if (seen.has(task.templateId)) continue;
    items.push({
      templateId: task.templateId,
      taskId: task.id,
      name: task.name,
      categoryName: task.categoryName,
      locationName: task.locationName,
      timeLabel: task.dueStartAt,
      bucket: task.bucket,
      done: DONE.has(task.status),
    });
  }

  return items;
}

export async function saveTaskNote(taskId: string, userId: string, body: string) {
  const task = await getWorkerTask(userId, taskId);
  if (!task) throw new Error("errors.tasks.taskNotAssignedToYou");
  const text = body.trim();
  if (!text) throw new Error("errors.worker.noteRequired");
  const db = getDb();
  const now = new Date().toISOString();
  await db.insert(taskWorkerNotes).values({
    id: crypto.randomUUID(),
    taskInstanceId: taskId,
    userId,
    body: text,
    createdAt: now,
  });
}

export type HerdCow = {
  id: string;
  name: string;
  tag: string | null;
  internalCode: string;
  breed: string | null;
  shed: string | null;
  kind: HerdKind;
  gender: string;
  status: string;
};

export async function listHerd(farmId = DEFAULT_FARM_ID): Promise<HerdCow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: cows.id,
      name: cows.name,
      tag: cows.currentTagNumber,
      internalCode: cows.internalCode,
      breed: cows.breed,
      shed: farmLocations.name,
      gender: cows.gender,
      status: cows.status,
      lactationStatus: cows.lactationStatus,
      approximateAgeYears: cows.approximateAgeYears,
    })
    .from(cows)
    .leftJoin(farmLocations, eq(cows.locationId, farmLocations.id))
    .where(eq(cows.farmId, farmId))
    .orderBy(asc(cows.internalCode))
    .all();

  return rows
    .filter((row) => row.status === "ACTIVE")
    .map((row) => ({
      id: row.id,
      name: row.name,
      tag: row.tag,
      internalCode: row.internalCode,
      breed: row.breed,
      shed: row.shed,
      gender: row.gender,
      status: row.status,
      kind: herdKind(row),
    }));
}

export async function findCowByTag(raw: string, farmId = DEFAULT_FARM_ID) {
  const needle = raw.trim().toLowerCase();
  if (!needle) return null;
  const herd = await listHerd(farmId);
  return (
    herd.find((cow) => cow.tag?.toLowerCase() === needle) ??
    herd.find((cow) => cow.internalCode.toLowerCase() === needle) ??
    herd.find((cow) => cow.tag?.toLowerCase().replace(/\s+/g, "") === needle.replace(/\s+/g, "")) ??
    null
  );
}

export type CowProfile = {
  cow: HerdCow & { dateOfBirth: string | null; notes: string | null };
  todayLitres: number;
  averageLitres: number;
  series: { dateKey: string; day: number; litres: number }[];
  lastCheckup: string | null;
  records: {
    id: string;
    kind: string;
    status: string;
    note: string | null;
    recordedAt: string;
    photoKey: string | null;
  }[];
};

export async function getCowProfile(cowId: string): Promise<CowProfile | null> {
  const db = getDb();
  const row = await db
    .select({
      id: cows.id,
      name: cows.name,
      tag: cows.currentTagNumber,
      internalCode: cows.internalCode,
      breed: cows.breed,
      shed: farmLocations.name,
      gender: cows.gender,
      status: cows.status,
      lactationStatus: cows.lactationStatus,
      approximateAgeYears: cows.approximateAgeYears,
      dateOfBirth: cows.dateOfBirth,
      notes: cows.notes,
      farmId: cows.farmId,
    })
    .from(cows)
    .leftJoin(farmLocations, eq(cows.locationId, farmLocations.id))
    .where(eq(cows.id, cowId))
    .get();
  if (!row || row.status !== "ACTIVE") return null;

  const milkRows = await db
    .select({ litres: milkEntries.litres, farmDate: milkSessions.farmDate })
    .from(milkEntries)
    .innerJoin(milkSessions, eq(milkEntries.sessionId, milkSessions.id))
    .where(eq(milkEntries.cowId, cowId))
    .all();

  const byDate = new Map<string, number>();
  for (const entry of milkRows) {
    byDate.set(entry.farmDate, (byDate.get(entry.farmDate) ?? 0) + entry.litres);
  }
  const today = farmDateKey();
  const series = Array.from({ length: 7 }, (_, index) => {
    const dateKey = addDaysBack(today, 6 - index);
    const parts = dateKey.split("-");
    return {
      dateKey,
      day: Number(parts[2]),
      litres: Math.round((byDate.get(dateKey) ?? 0) * 10) / 10,
    };
  });
  const positive = series.filter((point) => point.litres > 0);
  const averageLitres =
    positive.length === 0
      ? 0
      : Math.round((positive.reduce((sum, point) => sum + point.litres, 0) / positive.length) * 10) / 10;

  let records: CowProfile["records"] = [];
  try {
    records = await db
      .select({
        id: cowMedicalRecords.id,
        kind: cowMedicalRecords.kind,
        status: cowMedicalRecords.status,
        note: cowMedicalRecords.note,
        recordedAt: cowMedicalRecords.recordedAt,
        photoKey: cowMedicalRecords.photoKey,
      })
      .from(cowMedicalRecords)
      .where(eq(cowMedicalRecords.cowId, cowId))
      .orderBy(desc(cowMedicalRecords.recordedAt))
      .all();
  } catch {
    records = [];
  }

  const lastCheckup = records.find((record) => record.kind === "checkup")?.recordedAt ?? null;

  return {
    cow: {
      id: row.id,
      name: row.name,
      tag: row.tag,
      internalCode: row.internalCode,
      breed: row.breed,
      shed: row.shed,
      gender: row.gender,
      status: row.status,
      kind: herdKind(row),
      dateOfBirth: row.dateOfBirth,
      notes: row.notes,
    },
    todayLitres: byDate.get(today) ?? 0,
    averageLitres,
    series,
    lastCheckup,
    records,
  };
}

function addDaysBack(dateKey: string, days: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = Date.UTC(year!, month! - 1, day!) - days * 24 * 60 * 60 * 1000;
  const date = new Date(utc);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export async function logCowMilk(input: { cowId: string; userId: string; litres: number; notes?: string }) {
  const farmDate = farmDateKey();
  let session;
  try {
    session = await openMilkSession({ userId: input.userId, farmDate });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("sessionAlreadyCompleted")) throw error;
    session = await openMilkSession({ userId: input.userId, farmDate, shift: "EVENING" });
  }
  if (!session) throw new Error("errors.milk.sessionNotFound");
  return upsertMilkEntry({
    sessionId: session.id,
    cowId: input.cowId,
    litres: input.litres,
    userId: input.userId,
    notes: input.notes,
  });
}

async function storeImage(input: {
  farmId: string;
  category: "problems" | "medical";
  bytes: ArrayBuffer;
  contentType: string;
}) {
  const type = input.contentType.split(";")[0]!.trim().toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
    throw new Error("errors.worker.photoType");
  }
  if (input.bytes.byteLength <= 0 || input.bytes.byteLength > 4 * 1024 * 1024) {
    throw new Error("errors.worker.photoSize");
  }
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const key = buildFarmObjectKey(input.farmId, input.category, `${crypto.randomUUID()}.${ext}`);
  await getR2().put(key, input.bytes, { httpMetadata: { contentType: type } });
  return key;
}

export async function addMedicalRecord(input: {
  cowId: string;
  userId: string;
  kind: string;
  note: string;
  photo?: { bytes: ArrayBuffer; contentType: string } | null;
}) {
  const db = getDb();
  const cow = await db.select().from(cows).where(eq(cows.id, input.cowId)).get();
  if (!cow || cow.status !== "ACTIVE") throw new Error("errors.milk.cowNotFound");
  const note = input.note.trim();
  if (!note) throw new Error("errors.worker.noteRequired");
  const now = new Date().toISOString();
  const photoKey = input.photo
    ? await storeImage({
        farmId: cow.farmId,
        category: "medical",
        bytes: input.photo.bytes,
        contentType: input.photo.contentType,
      })
    : null;
  const id = crypto.randomUUID();
  const openEnded = input.kind === "checkup" || input.kind === "vaccination" || input.kind === "report";
  await db.insert(cowMedicalRecords).values({
    id,
    farmId: cow.farmId,
    cowId: cow.id,
    kind: input.kind,
    status: openEnded ? "RESOLVED" : "OPEN",
    note,
    photoKey,
    recordedAt: now,
    recordedBy: input.userId,
    resolvedAt: openEnded ? now : null,
    resolvedBy: openEnded ? input.userId : null,
    createdAt: now,
  });
  await writeAuditLog({
    farmId: cow.farmId,
    actorId: input.userId,
    event: "medical.logged",
    entityType: "medical",
    entityId: id,
    after: { cowId: cow.id, kind: input.kind, note },
  });
  return id;
}

export async function resolveMedicalRecord(recordId: string, userId: string) {
  const db = getDb();
  const record = await db.select().from(cowMedicalRecords).where(eq(cowMedicalRecords.id, recordId)).get();
  if (!record) throw new Error("errors.worker.notFound");
  if (record.status === "RESOLVED") return;
  const now = new Date().toISOString();
  await db
    .update(cowMedicalRecords)
    .set({ status: "RESOLVED", resolvedAt: now, resolvedBy: userId })
    .where(eq(cowMedicalRecords.id, recordId));
  await writeAuditLog({
    farmId: record.farmId,
    actorId: userId,
    event: "medical.resolved",
    entityType: "medical",
    entityId: recordId,
    before: { status: record.status },
    after: { status: "RESOLVED" },
  });
}

export type ProblemRow = {
  id: string;
  type: string;
  status: string;
  locationText: string | null;
  note: string | null;
  cowId: string | null;
  cowName: string | null;
  photoKey: string | null;
  createdAt: string;
  reporterId: string;
  reporterName: string;
};

export async function listProblems(farmId = DEFAULT_FARM_ID): Promise<ProblemRow[]> {
  try {
    return await listProblemsUnsafe(farmId);
  } catch {
    return [];
  }
}

async function listProblemsUnsafe(farmId: string): Promise<ProblemRow[]> {
  const db = getDb();
  return db
    .select({
      id: problems.id,
      type: problems.type,
      status: problems.status,
      locationText: problems.locationText,
      note: problems.note,
      cowId: problems.cowId,
      cowName: cows.name,
      photoKey: problems.photoKey,
      createdAt: problems.createdAt,
      reporterId: problems.reporterId,
      reporterName: users.displayName,
    })
    .from(problems)
    .innerJoin(users, eq(problems.reporterId, users.id))
    .leftJoin(cows, eq(problems.cowId, cows.id))
    .where(eq(problems.farmId, farmId))
    .orderBy(desc(problems.createdAt))
    .all();
}

export async function reportProblem(input: {
  userId: string;
  type: string;
  locationText?: string;
  note?: string;
  cowId?: string;
  photo?: { bytes: ArrayBuffer; contentType: string } | null;
  farmId?: string;
}) {
  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  let cowId: string | null = null;
  if (input.cowId) {
    const cow = await db.select().from(cows).where(eq(cows.id, input.cowId)).get();
    if (!cow || cow.farmId !== farmId) throw new Error("errors.milk.cowNotFound");
    cowId = cow.id;
  }
  const photoKey = input.photo
    ? await storeImage({
        farmId,
        category: "problems",
        bytes: input.photo.bytes,
        contentType: input.photo.contentType,
      })
    : null;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(problems).values({
    id,
    farmId,
    reporterId: input.userId,
    type: input.type,
    status: "OPEN",
    locationText: input.locationText?.trim() || null,
    note: input.note?.trim() || null,
    cowId,
    photoKey,
    createdAt: now,
  });
  await writeAuditLog({
    farmId,
    actorId: input.userId,
    event: "problem.reported",
    entityType: "problem",
    entityId: id,
    after: { type: input.type, cowId, locationText: input.locationText?.trim() || null },
  });
  return id;
}

export async function resolveProblem(problemId: string, userId: string, allowAny: boolean) {
  const db = getDb();
  const problem = await db.select().from(problems).where(eq(problems.id, problemId)).get();
  if (!problem) throw new Error("errors.worker.notFound");
  if (!allowAny && problem.reporterId !== userId) throw new Error("Forbidden");
  if (problem.status === "RESOLVED") return;
  const now = new Date().toISOString();
  await db
    .update(problems)
    .set({ status: "RESOLVED", resolvedAt: now, resolvedBy: userId })
    .where(eq(problems.id, problemId));
  await writeAuditLog({
    farmId: problem.farmId,
    actorId: userId,
    event: "problem.resolved",
    entityType: "problem",
    entityId: problemId,
    before: { status: problem.status },
    after: { status: "RESOLVED" },
  });
}

export async function readStoredObject(key: string) {
  if (!key.startsWith("farm/") || key.includes("..")) return null;
  const object = await getR2().get(key);
  if (!object) return null;
  return object;
}

export function greetingKey(date = new Date()) {
  const hour = toFarmParts(date).hour;
  if (hour < 12) return "worker.today.morning";
  if (hour < 17) return "worker.today.afternoon";
  return "worker.today.evening";
}

export async function countOpenProblems(farmId = DEFAULT_FARM_ID) {
  try {
    const db = getDb();
    const row = await db
      .select({ count: sql<number>`count(*)` })
      .from(problems)
      .where(and(eq(problems.farmId, farmId), eq(problems.status, "OPEN")))
      .get();
    return Number(row?.count ?? 0);
  } catch {
    return 0;
  }
}
