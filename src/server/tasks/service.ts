import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";

import { getDb } from "@/db/client";
import {
  employeeProfiles,
  taskAssignments,
  taskCategories,
  taskInstances,
  taskProofs,
  taskScheduleRules,
  taskTemplates,
  taskTemplateVersions,
  userRoles,
  users,
} from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import type { ProofType, ScheduleType, TaskScope } from "@/lib/constants/tasks";
import {
  daysBetweenFarmDates,
  farmDateKey,
  farmLocalToUtc,
  listFarmDateKeys,
  weekdayOfFarmDate,
} from "@/lib/formatting/farm-time";
import {
  getConfirmedProofForTask,
  listConfirmedProofIdsByTaskIds,
  listConfirmedProofsForTask,
} from "@/server/proof/service";
import { writeAuditLog } from "@/server/audit/service";
import { getR2 } from "@/server/storage/r2";

function clampHorizonWeeks(value: number | undefined | null) {
  const n = Number.isFinite(value) ? Math.trunc(value as number) : 1;
  return Math.min(8, Math.max(1, n || 1));
}

function horizonDaysAhead(weeks: number | undefined | null) {
  return clampHorizonWeeks(weeks) * 7;
}

export async function listCategories(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(taskCategories)
    .where(eq(taskCategories.farmId, farmId))
    .orderBy(asc(taskCategories.sortOrder), asc(taskCategories.name))
    .all();
}

export async function createCategory(input: {
  name: string;
  code: string;
  farmId?: string;
}) {
  const db = getDb();
  const id = crypto.randomUUID();
  await db.insert(taskCategories).values({
    id,
    farmId: input.farmId ?? DEFAULT_FARM_ID,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase().replace(/\s+/g, "_"),
  });
  return id;
}

export async function updateCategory(input: { id: string; name: string; code: string }) {
  const db = getDb();
  const existing = await db
    .select()
    .from(taskCategories)
    .where(eq(taskCategories.id, input.id))
    .get();
  if (!existing) throw new Error("errors.tasks.categoryNotFound");

  await db
    .update(taskCategories)
    .set({
      name: input.name.trim(),
      code: input.code.trim().toUpperCase().replace(/\s+/g, "_"),
    })
    .where(eq(taskCategories.id, input.id));
}

export async function listTemplates(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: taskTemplates.id,
      name: taskTemplates.name,
      description: taskTemplates.description,
      isActive: taskTemplates.isActive,
      horizonWeeks: taskTemplates.horizonWeeks,
      categoryId: taskTemplates.categoryId,
      categoryName: taskCategories.name,
      currentVersionId: taskTemplates.currentVersionId,
    })
    .from(taskTemplates)
    .innerJoin(taskCategories, eq(taskTemplates.categoryId, taskCategories.id))
    .where(eq(taskTemplates.farmId, farmId))
    .orderBy(asc(taskTemplates.name))
    .all();
}

export async function getTemplateDetail(templateId: string) {
  const db = getDb();
  const template = await db.select().from(taskTemplates).where(eq(taskTemplates.id, templateId)).get();
  if (!template) return null;
  const version = template.currentVersionId
    ? await db
        .select()
        .from(taskTemplateVersions)
        .where(eq(taskTemplateVersions.id, template.currentVersionId))
        .get()
    : null;
  const schedules = await db
    .select()
    .from(taskScheduleRules)
    .where(eq(taskScheduleRules.templateId, templateId))
    .all();
  return { template, version, schedules };
}

async function resolveAssignees(assigneeType: string, assigneeId: string | null | undefined) {
  const db = getDb();
  if (!assigneeId) return [] as string[];
  if (assigneeType === "USER") return [assigneeId];
  if (assigneeType === "ROLE") {
    const rows = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(eq(userRoles.roleId, assigneeId))
      .all();
    return rows.map((r) => r.userId);
  }
  return [];
}

export async function createTemplate(input: {
  name: string;
  categoryId: string;
  description?: string;
  instructions?: string;
  scopeType?: TaskScope;
  scopeId?: string;
  assigneeType?: "USER" | "ROLE";
  assigneeId?: string;
  proofType?: ProofType;
  proofMinSeconds?: number;
  proofMaxSeconds?: number;
  quantityRequired?: boolean;
  quantityUnit?: string;
  notesRequired?: boolean;
  locationRequired?: boolean;
  cowRequired?: boolean;
  scheduleType: ScheduleType;
  windowStart: string;
  windowEnd: string;
  intervalDays?: number;
  weekdays?: number[];
  startDate?: string;
  endDate?: string;
  graceMinutes?: number;
  horizonWeeks?: number;
  farmId?: string;
}) {
  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const category = await db
    .select()
    .from(taskCategories)
    .where(eq(taskCategories.id, input.categoryId))
    .get();
  if (!category) throw new Error("Category not found");

  const templateId = crypto.randomUUID();
  const versionId = crypto.randomUUID();
  const scheduleId = crypto.randomUUID();

  await db.insert(taskTemplates).values({
    id: templateId,
    farmId,
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    instructions: input.instructions?.trim() || null,
    isActive: true,
    horizonWeeks: clampHorizonWeeks(input.horizonWeeks),
    currentVersionId: versionId,
  });

  await db.insert(taskTemplateVersions).values({
    id: versionId,
    templateId,
    versionNumber: 1,
    name: input.name.trim(),
    categoryId: category.id,
    categoryName: category.name,
    description: input.description?.trim() || null,
    instructions: input.instructions?.trim() || null,
    scopeType: input.scopeType ?? "GENERAL",
    scopeId: input.scopeId || null,
    assigneeType: input.assigneeType ?? "USER",
    assigneeId: input.assigneeId || null,
    proofType: input.proofType ?? "NONE",
    proofMinSeconds: input.proofMinSeconds ?? 5,
    proofMaxSeconds: input.proofMaxSeconds ?? 10,
    quantityRequired: input.quantityRequired ?? false,
    quantityUnit: input.quantityUnit || null,
    notesRequired: input.notesRequired ?? false,
    locationRequired: input.locationRequired ?? false,
    cowRequired: input.cowRequired ?? false,
  });

  await db.insert(taskScheduleRules).values({
    id: scheduleId,
    templateId,
    scheduleType: input.scheduleType,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    intervalDays: input.intervalDays ?? null,
    weekdaysJson: input.weekdays ? JSON.stringify(input.weekdays) : null,
    startDate: input.startDate || farmDateKey(),
    endDate: input.endDate || null,
    graceMinutes: input.graceMinutes ?? 15,
    isActive: true,
  });

  try {
    await generateTasks({ farmId, templateId });
  } catch {
    /* Today's list will fill the gap on next load */
  }

  return templateId;
}

export type TemplateEditorRow = {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  isActive: boolean;
  horizonWeeks: number;
  instructions: string | null;
  assigneeId: string | null;
  proofType: string;
  scheduleType: string;
  windowStart: string;
  windowEnd: string;
  intervalDays: number | null;
  weekdays: number[];
  graceMinutes: number;
};

/** Routines with current version + primary schedule for the admin editor. */
export async function listTemplatesForEditor(farmId = DEFAULT_FARM_ID): Promise<TemplateEditorRow[]> {
  const templates = await listTemplates(farmId);
  const rows: TemplateEditorRow[] = [];

  for (const template of templates) {
    const detail = await getTemplateDetail(template.id);
    if (!detail) continue;
    const schedule =
      detail.schedules.find((rule) => rule.isActive) ?? detail.schedules[0] ?? null;
    const version = detail.version;
    let weekdays: number[] = [];
    if (schedule?.weekdaysJson) {
      try {
        weekdays = JSON.parse(schedule.weekdaysJson) as number[];
      } catch {
        weekdays = [];
      }
    }
    rows.push({
      id: template.id,
      name: template.name,
      categoryId: template.categoryId,
      categoryName: template.categoryName,
      isActive: template.isActive,
      horizonWeeks: clampHorizonWeeks(template.horizonWeeks),
      instructions: version?.instructions ?? detail.template.instructions,
      assigneeId: version?.assigneeId ?? null,
      proofType: version?.proofType ?? "NONE",
      scheduleType: schedule?.scheduleType ?? "DAILY",
      windowStart: schedule?.windowStart ?? "07:00",
      windowEnd: schedule?.windowEnd ?? "08:00",
      intervalDays: schedule?.intervalDays ?? null,
      weekdays,
      graceMinutes: schedule?.graceMinutes ?? 15,
    });
  }

  return rows;
}

/** Update routine: new immutable version + refresh active schedule. Affects future generation only. */
export async function updateTemplate(
  templateId: string,
  input: {
    name: string;
    categoryId: string;
    description?: string;
    instructions?: string;
    scopeType?: TaskScope;
    scopeId?: string;
    assigneeType?: "USER" | "ROLE";
    assigneeId?: string;
    proofType?: ProofType;
    proofMinSeconds?: number;
    proofMaxSeconds?: number;
    quantityRequired?: boolean;
    quantityUnit?: string;
    notesRequired?: boolean;
    locationRequired?: boolean;
    cowRequired?: boolean;
    scheduleType: ScheduleType;
    windowStart: string;
    windowEnd: string;
    intervalDays?: number;
    weekdays?: number[];
    startDate?: string;
    endDate?: string;
    graceMinutes?: number;
    horizonWeeks?: number;
  },
) {
  const db = getDb();
  const template = await db.select().from(taskTemplates).where(eq(taskTemplates.id, templateId)).get();
  if (!template) throw new Error("errors.tasks.templateNotFound");

  const category = await db
    .select()
    .from(taskCategories)
    .where(eq(taskCategories.id, input.categoryId))
    .get();
  if (!category) throw new Error("errors.tasks.categoryNotFound");

  const latestVersion = await db
    .select()
    .from(taskTemplateVersions)
    .where(eq(taskTemplateVersions.templateId, templateId))
    .orderBy(asc(taskTemplateVersions.versionNumber))
    .all();
  const nextVersionNumber =
    latestVersion.length > 0
      ? Math.max(...latestVersion.map((row) => row.versionNumber)) + 1
      : 1;

  const versionId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .update(taskTemplates)
    .set({
      categoryId: input.categoryId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      instructions: input.instructions?.trim() || null,
      horizonWeeks: clampHorizonWeeks(input.horizonWeeks ?? template.horizonWeeks),
      currentVersionId: versionId,
      updatedAt: now,
    })
    .where(eq(taskTemplates.id, templateId));

  await db.insert(taskTemplateVersions).values({
    id: versionId,
    templateId,
    versionNumber: nextVersionNumber,
    name: input.name.trim(),
    categoryId: category.id,
    categoryName: category.name,
    description: input.description?.trim() || null,
    instructions: input.instructions?.trim() || null,
    scopeType: input.scopeType ?? "GENERAL",
    scopeId: input.scopeId || null,
    assigneeType: input.assigneeType ?? "USER",
    assigneeId: input.assigneeId || null,
    proofType: input.proofType ?? "NONE",
    proofMinSeconds: input.proofMinSeconds ?? 5,
    proofMaxSeconds: input.proofMaxSeconds ?? 10,
    quantityRequired: input.quantityRequired ?? false,
    quantityUnit: input.quantityUnit || null,
    notesRequired: input.notesRequired ?? false,
    locationRequired: input.locationRequired ?? false,
    cowRequired: input.cowRequired ?? false,
  });

  const activeSchedule = await db
    .select()
    .from(taskScheduleRules)
    .where(and(eq(taskScheduleRules.templateId, templateId), eq(taskScheduleRules.isActive, true)))
    .get();

  const scheduleValues = {
    scheduleType: input.scheduleType,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    intervalDays: input.intervalDays ?? null,
    weekdaysJson: input.weekdays ? JSON.stringify(input.weekdays) : null,
    startDate: input.startDate || activeSchedule?.startDate || farmDateKey(),
    endDate: input.endDate ?? activeSchedule?.endDate ?? null,
    graceMinutes: input.graceMinutes ?? 15,
    isActive: true,
  };

  if (activeSchedule) {
    await db
      .update(taskScheduleRules)
      .set(scheduleValues)
      .where(eq(taskScheduleRules.id, activeSchedule.id));
  } else {
    await db.insert(taskScheduleRules).values({
      id: crypto.randomUUID(),
      templateId,
      ...scheduleValues,
    });
  }

  // New version changes occurrence keys   drop not-started upcoming slots so ensure
  // does not leave duplicates next to the previous version’s instances.
  if (template.isActive) {
    await clearOpenUpcomingInstancesForTemplate(templateId);
    try {
      await generateTasks({ farmId: template.farmId, templateId });
    } catch {
      /* Today's list will fill the gap on next load */
    }
  }
}

/** Not-started (incl. overdue never started) from today onward for one routine. */
async function clearOpenUpcomingInstancesForTemplate(templateId: string) {
  const db = getDb();
  const todayStart = farmLocalToUtc(farmDateKey(), "00:00").toISOString();
  const openUpcoming = await db
    .select({ id: taskInstances.id })
    .from(taskInstances)
    .where(
      and(
        eq(taskInstances.templateId, templateId),
        inArray(taskInstances.status, ["SCHEDULED", "ASSIGNED", "OVERDUE"]),
        gte(taskInstances.dueStartAt, todayStart),
      ),
    )
    .all();
  await hardDeleteTaskInstances(openUpcoming.map((row) => row.id));
}

function shouldGenerateOnDate(
  rule: typeof taskScheduleRules.$inferSelect,
  dateKey: string,
) {
  if (rule.startDate && dateKey < rule.startDate) return false;
  if (rule.endDate && dateKey > rule.endDate) return false;

  if (rule.scheduleType === "ONE_TIME") {
    return dateKey === (rule.startDate ?? dateKey);
  }
  if (rule.scheduleType === "DAILY") return true;
  if (rule.scheduleType === "EVERY_N_DAYS") {
    const start = rule.startDate ?? dateKey;
    const interval = rule.intervalDays && rule.intervalDays > 0 ? rule.intervalDays : 1;
    const delta = daysBetweenFarmDates(start, dateKey);
    return delta >= 0 && delta % interval === 0;
  }
  if (rule.scheduleType === "WEEKDAYS") {
    const days: number[] = rule.weekdaysJson ? JSON.parse(rule.weekdaysJson) : [];
    return days.includes(weekdayOfFarmDate(dateKey));
  }
  return false;
}

export async function generateTasks(options?: {
  daysAhead?: number;
  farmId?: string;
  templateId?: string;
}) {
  const db = getDb();
  const farmId = options?.farmId ?? DEFAULT_FARM_ID;
  const today = farmDateKey();
  const fallbackDaysAhead =
    options?.daysAhead != null ? Math.max(0, Math.trunc(options.daysAhead)) : null;

  const templates = await db
    .select()
    .from(taskTemplates)
    .where(
      options?.templateId
        ? and(
            eq(taskTemplates.farmId, farmId),
            eq(taskTemplates.id, options.templateId),
            eq(taskTemplates.isActive, true),
          )
        : and(eq(taskTemplates.farmId, farmId), eq(taskTemplates.isActive, true)),
    )
    .all();

  let created = 0;
  let maxDaysAhead = 0;

  for (const template of templates) {
    if (!template.currentVersionId) continue;
    const version = await db
      .select()
      .from(taskTemplateVersions)
      .where(eq(taskTemplateVersions.id, template.currentVersionId))
      .get();
    if (!version) continue;

    const daysAhead = fallbackDaysAhead ?? horizonDaysAhead(template.horizonWeeks);
    maxDaysAhead = Math.max(maxDaysAhead, daysAhead);
    const dateKeys = listFarmDateKeys(today, daysAhead);
    if (dateKeys.length === 0) continue;

    const rules = await db
      .select()
      .from(taskScheduleRules)
      .where(and(eq(taskScheduleRules.templateId, template.id), eq(taskScheduleRules.isActive, true)))
      .all();

    const assigneeIds = await resolveAssignees(version.assigneeType, version.assigneeId);

    const rangeStart = farmLocalToUtc(dateKeys[0]!, "00:00").toISOString();
    const rangeEnd = farmLocalToUtc(dateKeys[dateKeys.length - 1]!, "23:59").toISOString();
    const existingRows = await db
      .select({
        occurrenceKey: taskInstances.occurrenceKey,
        dueStartAt: taskInstances.dueStartAt,
        status: taskInstances.status,
      })
      .from(taskInstances)
      .where(
        and(
          eq(taskInstances.templateId, template.id),
          gte(taskInstances.dueStartAt, rangeStart),
          lte(taskInstances.dueStartAt, rangeEnd),
        ),
      )
      .all();

    const existingKeys = new Set(existingRows.map((row) => row.occurrenceKey));
    const openSlots = new Set(
      existingRows
        .filter((row) =>
          ["SCHEDULED", "ASSIGNED", "OVERDUE", "IN_PROGRESS"].includes(row.status),
        )
        .map((row) => row.dueStartAt),
    );

    for (const rule of rules) {
      if (!rule.windowStart || !rule.windowEnd) continue;

      for (const dateKey of dateKeys) {
        if (!shouldGenerateOnDate(rule, dateKey)) continue;

        const dueStart = farmLocalToUtc(dateKey, rule.windowStart);
        let dueEnd = farmLocalToUtc(dateKey, rule.windowEnd);
        if (dueEnd <= dueStart) {
          dueEnd = new Date(dueEnd.getTime() + 24 * 60 * 60 * 1000);
        }
        const graceUntil = new Date(dueEnd.getTime() + rule.graceMinutes * 60 * 1000);
        const scopePart = version.scopeId ?? version.scopeType;
        const dueStartIso = dueStart.toISOString();
        const occurrenceKey = `${version.id}:${rule.id}:${dueStartIso}:${scopePart}`;

        if (existingKeys.has(occurrenceKey) || openSlots.has(dueStartIso)) continue;

        const instanceId = crypto.randomUUID();
        const status = assigneeIds.length > 0 ? "ASSIGNED" : "SCHEDULED";

        await db.insert(taskInstances).values({
          id: instanceId,
          farmId,
          templateId: template.id,
          templateVersionId: version.id,
          scheduleRuleId: rule.id,
          occurrenceKey,
          name: version.name,
          instructions: version.instructions,
          categoryName: version.categoryName,
          proofType: version.proofType,
          proofMinSeconds: version.proofMinSeconds,
          proofMaxSeconds: version.proofMaxSeconds,
          quantityRequired: version.quantityRequired,
          quantityUnit: version.quantityUnit,
          status,
          dueStartAt: dueStartIso,
          dueEndAt: dueEnd.toISOString(),
          graceUntilAt: graceUntil.toISOString(),
          locationId: version.scopeType === "LOCATION" ? version.scopeId : null,
          scopeType: version.scopeType,
          scopeId: version.scopeId,
        });

        for (const userId of assigneeIds) {
          await db.insert(taskAssignments).values({
            id: crypto.randomUUID(),
            taskInstanceId: instanceId,
            userId,
          });
        }

        existingKeys.add(occurrenceKey);
        openSlots.add(dueStartIso);
        created += 1;
      }
    }
  }

  return { created, daysAhead: maxDaysAhead };
}

/** Drop duplicate open slots (same routine + due start), keeping the current-version row when possible. */
async function dedupeOpenUpcomingInstances(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const todayStart = farmLocalToUtc(farmDateKey(), "00:00").toISOString();
  const open = await db
    .select({
      id: taskInstances.id,
      templateId: taskInstances.templateId,
      templateVersionId: taskInstances.templateVersionId,
      dueStartAt: taskInstances.dueStartAt,
      createdAt: taskInstances.createdAt,
    })
    .from(taskInstances)
    .where(
      and(
        eq(taskInstances.farmId, farmId),
        inArray(taskInstances.status, ["SCHEDULED", "ASSIGNED", "OVERDUE"]),
        gte(taskInstances.dueStartAt, todayStart),
      ),
    )
    .all();

  if (open.length < 2) return;

  const templates = await db
    .select({ id: taskTemplates.id, currentVersionId: taskTemplates.currentVersionId })
    .from(taskTemplates)
    .where(eq(taskTemplates.farmId, farmId))
    .all();
  const currentByTemplate = new Map(templates.map((t) => [t.id, t.currentVersionId]));

  const groups = new Map<string, typeof open>();
  for (const row of open) {
    const key = `${row.templateId}:${row.dueStartAt}`;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const toDelete: string[] = [];
  for (const rows of groups.values()) {
    if (rows.length < 2) continue;
    const currentVersionId = currentByTemplate.get(rows[0]!.templateId);
    const keep =
      rows.find((r) => r.templateVersionId === currentVersionId) ??
      [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]!;
    for (const row of rows) {
      if (row.id !== keep.id) toDelete.push(row.id);
    }
  }

  await hardDeleteTaskInstances(toDelete);
}

/** Cheap safety net on page load: fill only today's missing slots. */
export async function ensureUpcomingTasks(farmId = DEFAULT_FARM_ID) {
  try {
    await dedupeOpenUpcomingInstances(farmId);
    return await generateTasks({ farmId, daysAhead: 0 });
  } catch {
    return { created: 0, daysAhead: 0 };
  }
}

export async function reconcileOverdue(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const now = new Date().toISOString();
  const open = await db
    .select()
    .from(taskInstances)
    .where(
      and(
        eq(taskInstances.farmId, farmId),
        inArray(taskInstances.status, ["SCHEDULED", "ASSIGNED", "IN_PROGRESS"]),
      ),
    )
    .all();

  let updated = 0;
  for (const task of open) {
    if (task.graceUntilAt < now) {
      await db
        .update(taskInstances)
        .set({ status: "OVERDUE", updatedAt: now })
        .where(eq(taskInstances.id, task.id));
      updated += 1;
    }
  }
  return updated;
}

export async function listInstancesForFarmDate(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  await ensureUpcomingTasks(farmId);
  await reconcileOverdue(farmId);
  const db = getDb();
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(
    listFarmDateKeys(dateKey, 1)[1]!,
    "00:00",
  ).toISOString();

  const rows = await db
    .select()
    .from(taskInstances)
    .where(eq(taskInstances.farmId, farmId))
    .orderBy(asc(taskInstances.dueStartAt))
    .all();

  return rows.filter((r) => r.dueStartAt >= start && r.dueStartAt < endExclusive);
}

export async function listTasksForUser(userId: string, dateKey = farmDateKey()) {
  await ensureUpcomingTasks();
  await reconcileOverdue();
  const db = getDb();
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(listFarmDateKeys(dateKey, 1)[1]!, "00:00").toISOString();

  const rows = await db
    .select({
      id: taskInstances.id,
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
    })
    .from(taskAssignments)
    .innerJoin(taskInstances, eq(taskAssignments.taskInstanceId, taskInstances.id))
    .where(eq(taskAssignments.userId, userId))
    .orderBy(asc(taskInstances.dueStartAt))
    .all();

  return rows.filter((r) => r.dueStartAt >= start && r.dueStartAt < endExclusive);
}

export function bucketTasks<T extends { status: string; dueStartAt: string; dueEndAt: string; graceUntilAt: string }>(
  tasks: T[],
  now = new Date(),
) {
  const nowMs = now.getTime();
  const overdue: T[] = [];
  const dueNow: T[] = [];
  const upcoming: T[] = [];
  const completed: T[] = [];

  for (const task of tasks) {
    if (["COMPLETED", "VERIFIED", "SUBMITTED"].includes(task.status)) {
      completed.push(task);
      continue;
    }
    if (task.status === "OVERDUE" || nowMs > new Date(task.graceUntilAt).getTime()) {
      overdue.push(task);
      continue;
    }
    const start = new Date(task.dueStartAt).getTime();
    const end = new Date(task.dueEndAt).getTime();
    if (nowMs >= start && nowMs <= end) {
      dueNow.push(task);
    } else if (nowMs < start) {
      upcoming.push(task);
    } else {
      // past window but still in grace
      dueNow.push(task);
    }
  }

  return { overdue, dueNow, upcoming, completed };
}

export async function startTask(taskId: string, userId: string) {
  const db = getDb();
  const assignment = await db
    .select()
    .from(taskAssignments)
    .where(and(eq(taskAssignments.taskInstanceId, taskId), eq(taskAssignments.userId, userId)))
    .get();
  if (!assignment) throw new Error("Task not assigned to you");

  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskId)).get();
  if (!task) throw new Error("Task not found");
  if (!["SCHEDULED", "ASSIGNED", "OVERDUE"].includes(task.status)) {
    throw new Error(`Cannot start task in status ${task.status}`);
  }

  const now = new Date().toISOString();
  await db
    .update(taskInstances)
    .set({ status: "IN_PROGRESS", startedAt: now, updatedAt: now })
    .where(eq(taskInstances.id, taskId));
}

export async function completeTask(taskId: string, userId: string) {
  const db = getDb();
  const assignment = await db
    .select()
    .from(taskAssignments)
    .where(and(eq(taskAssignments.taskInstanceId, taskId), eq(taskAssignments.userId, userId)))
    .get();
  if (!assignment) throw new Error("errors.tasks.taskNotAssignedToYou");

  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskId)).get();
  if (!task) throw new Error("errors.tasks.taskNotFound");
  if (!["IN_PROGRESS", "ASSIGNED", "OVERDUE"].includes(task.status)) {
    throw new Error("errors.tasks.cannotCompleteTaskStatus");
  }

  if (task.proofType === "VIDEO") {
    // Video tasks must be started (or overdue) so live proof can be recorded first.
    if (!["IN_PROGRESS", "OVERDUE"].includes(task.status)) {
      throw new Error("errors.proof.requiredBeforeComplete");
    }
    const proofs = await listConfirmedProofsForTask(taskId, userId);
    const phases = new Set(proofs.filter((proof) => proof.r2ObjectKey).map((proof) => proof.phase));
    const legacy = phases.has("PRIMARY");
    const pair = phases.has("BEFORE") && phases.has("AFTER");
    if (!legacy && !pair) {
      throw new Error("errors.proof.requiredBeforeComplete");
    }
  }

  const now = new Date().toISOString();
  await db
    .update(taskInstances)
    .set({ status: "COMPLETED", completedAt: now, updatedAt: now })
    .where(eq(taskInstances.id, taskId));

  await writeAuditLog({
    farmId: task.farmId,
    actorId: userId,
    event: "task.completed",
    entityType: "task",
    entityId: taskId,
    before: { status: task.status },
    after: { status: "COMPLETED" },
    metadata: { name: task.name },
  });
}

export type FarmOpsTask = {
  id: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  graceUntilAt: string;
  proofType: string;
  assignees: { userId: string; displayName: string; employeeCode: string | null }[];
  proofId: string | null;
};

/** Today's farm board for supervisors/admins tasks + assignees + proof ids. */
export async function listFarmOpsBoard(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID): Promise<FarmOpsTask[]> {
  const instances = await listInstancesForFarmDate(dateKey, farmId);
  if (instances.length === 0) return [];

  const ids = instances.map((t) => t.id);
  const db = getDb();
  const [assignmentRows, proofByTask] = await Promise.all([
    db
      .select({
        taskInstanceId: taskAssignments.taskInstanceId,
        userId: users.id,
        displayName: users.displayName,
        employeeCode: employeeProfiles.employeeCode,
      })
      .from(taskAssignments)
      .innerJoin(users, eq(taskAssignments.userId, users.id))
      .leftJoin(employeeProfiles, eq(employeeProfiles.userId, users.id))
      .where(inArray(taskAssignments.taskInstanceId, ids))
      .all(),
    listConfirmedProofIdsByTaskIds(ids),
  ]);

  const assigneesByTask = new Map<string, FarmOpsTask["assignees"]>();
  for (const row of assignmentRows) {
    const list = assigneesByTask.get(row.taskInstanceId) ?? [];
    list.push({
      userId: row.userId,
      displayName: row.displayName,
      employeeCode: row.employeeCode,
    });
    assigneesByTask.set(row.taskInstanceId, list);
  }

  return instances.map((task) => ({
    id: task.id,
    name: task.name,
    instructions: task.instructions,
    categoryName: task.categoryName,
    status: task.status,
    dueStartAt: task.dueStartAt,
    dueEndAt: task.dueEndAt,
    graceUntilAt: task.graceUntilAt,
    proofType: task.proofType,
    assignees: assigneesByTask.get(task.id) ?? [],
    proofId: proofByTask.get(task.id) ?? null,
  }));
}

export async function verifyTask(taskId: string, actorId: string) {
  const db = getDb();
  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskId)).get();
  if (!task) throw new Error("errors.tasks.taskNotFound");
  if (task.status !== "COMPLETED") {
    throw new Error("errors.tasks.cannotVerifyTaskStatus");
  }

  if (task.proofType === "VIDEO") {
    const proof = await getConfirmedProofForTask(taskId);
    if (!proof?.r2ObjectKey) throw new Error("errors.proof.requiredBeforeComplete");
  }

  const now = new Date().toISOString();
  await db
    .update(taskInstances)
    .set({ status: "VERIFIED", updatedAt: now })
    .where(eq(taskInstances.id, taskId));

  await writeAuditLog({
    farmId: task.farmId,
    actorId,
    event: "task.verified",
    entityType: "task",
    entityId: taskId,
    before: { status: "COMPLETED" },
    after: { status: "VERIFIED" },
    metadata: { name: task.name },
  });
}

export async function listAssignableEmployees(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      userId: users.id,
      displayName: users.displayName,
      employeeCode: employeeProfiles.employeeCode,
    })
    .from(employeeProfiles)
    .innerJoin(users, eq(employeeProfiles.userId, users.id))
    .where(and(eq(employeeProfiles.farmId, farmId), eq(employeeProfiles.employmentStatus, "ACTIVE")))
    .orderBy(asc(employeeProfiles.employeeCode))
    .all();
}

/** Hard-delete proofs/assignments/instances. Best-effort R2 cleanup. */
async function hardDeleteTaskInstances(instanceIds: string[]) {
  if (instanceIds.length === 0) return;
  const db = getDb();

  const proofs = await db
    .select({ id: taskProofs.id, r2ObjectKey: taskProofs.r2ObjectKey })
    .from(taskProofs)
    .where(inArray(taskProofs.taskInstanceId, instanceIds))
    .all();

  for (const proof of proofs) {
    if (!proof.r2ObjectKey) continue;
    try {
      await getR2().delete(proof.r2ObjectKey);
    } catch {
      /* best-effort */
    }
  }

  if (proofs.length > 0) {
    await db.delete(taskProofs).where(inArray(taskProofs.taskInstanceId, instanceIds));
  }
  await db.delete(taskAssignments).where(inArray(taskAssignments.taskInstanceId, instanceIds));
  await db.delete(taskInstances).where(inArray(taskInstances.id, instanceIds));
}

/** Permanently remove one scheduled task (and its proofs). */
export async function deleteTaskInstance(taskId: string) {
  const db = getDb();
  const task = await db.select().from(taskInstances).where(eq(taskInstances.id, taskId)).get();
  if (!task) throw new Error("errors.tasks.taskNotFound");
  await hardDeleteTaskInstances([taskId]);
}

/** Permanently remove a routine and all generated tasks under it. */
export async function deleteTemplate(templateId: string) {
  const db = getDb();
  const template = await db.select().from(taskTemplates).where(eq(taskTemplates.id, templateId)).get();
  if (!template) throw new Error("errors.tasks.templateNotFound");

  const instances = await db
    .select({ id: taskInstances.id })
    .from(taskInstances)
    .where(eq(taskInstances.templateId, templateId))
    .all();
  await hardDeleteTaskInstances(instances.map((row) => row.id));

  await db.delete(taskScheduleRules).where(eq(taskScheduleRules.templateId, templateId));
  await db
    .update(taskTemplates)
    .set({ currentVersionId: null, updatedAt: new Date().toISOString() })
    .where(eq(taskTemplates.id, templateId));
  await db.delete(taskTemplateVersions).where(eq(taskTemplateVersions.templateId, templateId));
  await db.delete(taskTemplates).where(eq(taskTemplates.id, templateId));
}

/** Permanently remove a work type and every routine under it. */
export async function deleteCategory(categoryId: string) {
  const db = getDb();
  const category = await db
    .select()
    .from(taskCategories)
    .where(eq(taskCategories.id, categoryId))
    .get();
  if (!category) throw new Error("errors.tasks.categoryNotFound");

  const templates = await db
    .select({ id: taskTemplates.id })
    .from(taskTemplates)
    .where(eq(taskTemplates.categoryId, categoryId))
    .all();

  for (const template of templates) {
    await deleteTemplate(template.id);
  }

  await db.delete(taskCategories).where(eq(taskCategories.id, categoryId));
}

/** Activate/deactivate a routine. Off removes future not-started instances; on fills the horizon. */
export async function setTemplateActive(templateId: string, isActive: boolean) {
  const db = getDb();
  const template = await db.select().from(taskTemplates).where(eq(taskTemplates.id, templateId)).get();
  if (!template) throw new Error("errors.tasks.templateNotFound");

  const now = new Date().toISOString();
  await db
    .update(taskTemplates)
    .set({ isActive, updatedAt: now })
    .where(eq(taskTemplates.id, templateId));

  if (!isActive) {
    await clearOpenUpcomingInstancesForTemplate(templateId);
    return;
  }

  try {
    await generateTasks({ farmId: template.farmId, templateId });
  } catch {
    /* Today's list will fill the gap on next load */
  }
}
