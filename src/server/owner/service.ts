import { and, asc, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import {
  cows,
  expenseCategories,
  expenses,
  farms,
  fodderItems,
  milkBuyers,
  milkEntries,
  milkLedgerEntries,
  milkSessions,
  roles,
  taskCategories,
  taskInstances,
  taskProofs,
  users,
} from "@/db/schema";
import { cowMedicalRecords, problems } from "@/db/schema/operations";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import type { TaskScope } from "@/lib/constants/tasks";
import { farmDateKey, farmLocalToUtc, listFarmDateKeys } from "@/lib/formatting/farm-time";
import { writeAuditLog } from "@/server/audit/service";
import { getFinanceSummary } from "@/server/finance/service";
import { getFarmMilkDaySummary } from "@/server/milk/service";
import {
  createTemplate,
  listAssignableEmployees,
  listFarmOpsBoard,
  type FarmOpsTask,
} from "@/server/tasks/service";
import { farmDayLabel } from "@/features/worker/format";
import { greetingKey, listHerd, listProblems } from "@/server/worker/service";

const ASSIGN_CATEGORY: Record<string, string> = {
  milk: "MILKING",
  fodder: "FODDER",
  water: "WATERING",
  clean: "SHED",
  health: "VET",
  general: "GENERAL",
};

const DEFAULT_FODDER = [
  { name: "Dry fodder", quantity: 120, unit: "kg", daysLeft: 8 },
  { name: "Green fodder", quantity: 40, unit: "kg", daysLeft: 2 },
  { name: "Cattle feed", quantity: 75, unit: "kg", daysLeft: 12 },
];

function inFarmDay(iso: string, dateKey: string) {
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(listFarmDateKeys(dateKey, 1)[1]!, "00:00").toISOString();
  return iso >= start && iso < endExclusive;
}

function doneStatus(status: string) {
  return ["COMPLETED", "VERIFIED", "SUBMITTED"].includes(status);
}

export async function getFarmSettings(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const farm = await db.select().from(farms).where(eq(farms.id, farmId)).get();
  return {
    id: farm?.id ?? farmId,
    name: farm?.name ?? "Gowshala",
    timezone: farm?.timezone ?? "Asia/Kolkata",
    milkRatePerLitre: farm?.milkRatePerLitre ?? 50,
  };
}

export async function setMilkRate(rate: number, farmId = DEFAULT_FARM_ID) {
  if (!Number.isFinite(rate) || rate <= 0 || rate > 1000) {
    throw new Error("errors.finance.invalidAmount");
  }
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .update(farms)
    .set({ milkRatePerLitre: Math.round(rate * 100) / 100, updatedAt: now })
    .where(eq(farms.id, farmId));
}

export async function ensureOwnerLookups(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  try {
    const existing = await db.select().from(fodderItems).where(eq(fodderItems.farmId, farmId)).all();
    if (existing.length === 0) {
      const now = new Date().toISOString();
      for (const [index, item] of DEFAULT_FODDER.entries()) {
        await db.insert(fodderItems).values({
          id: crypto.randomUUID(),
          farmId,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          daysLeft: item.daysLeft,
          sortOrder: index + 1,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  } catch {
    /* table may not exist until migration */
  }
}

export type OwnerBoardTask = FarmOpsTask & {
  locationName: string | null;
};

export async function listOwnerBoard(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID): Promise<OwnerBoardTask[]> {
  const board = await listFarmOpsBoard(dateKey, farmId);
  return board.map((task) => ({
    ...task,
    locationName: null,
  }));
}

export type OwnerStory = {
  proofId: string;
  taskId: string;
  taskName: string;
  categoryName: string;
  workerName: string;
  phase: string;
  at: string;
  durationSeconds: number | null;
};

export async function listOwnerStories(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID): Promise<OwnerStory[]> {
  const db = getDb();
  const start = farmLocalToUtc(dateKey, "00:00").toISOString();
  const endExclusive = farmLocalToUtc(listFarmDateKeys(dateKey, 1)[1]!, "00:00").toISOString();
  try {
    const rows = await db
      .select({
        proofId: taskProofs.id,
        taskId: taskProofs.taskInstanceId,
        taskName: taskInstances.name,
        categoryName: taskInstances.categoryName,
        workerName: users.displayName,
        phase: taskProofs.phase,
        at: taskProofs.serverReceivedAt,
        durationSeconds: taskProofs.durationSeconds,
        dueStartAt: taskInstances.dueStartAt,
      })
      .from(taskProofs)
      .innerJoin(taskInstances, eq(taskProofs.taskInstanceId, taskInstances.id))
      .innerJoin(users, eq(taskProofs.userId, users.id))
      .where(and(eq(taskProofs.farmId, farmId), eq(taskProofs.status, "CONFIRMED")))
      .orderBy(desc(taskProofs.createdAt))
      .all();
    return rows
      .filter((row) => row.dueStartAt >= start && row.dueStartAt < endExclusive)
      .map((row) => ({
        proofId: row.proofId,
        taskId: row.taskId,
        taskName: row.taskName,
        categoryName: row.categoryName,
        workerName: row.workerName,
        phase: row.phase,
        at: row.at ?? row.dueStartAt,
        durationSeconds: row.durationSeconds,
      }));
  } catch {
    return [];
  }
}

export type OwnerActivity = {
  id: string;
  at: string;
  title: string;
  subtitle: string;
  href: string;
  kind: "task" | "problem" | "milk";
};

export type OwnerDashboard = {
  greetingKey: string;
  dateLabel: string;
  farmName: string;
  displayName: string;
  milkRate: number;
  litres: number;
  income: number;
  expenses: number;
  balance: number;
  done: number;
  total: number;
  pending: number;
  overdue: number;
  workersAssigned: number;
  photosToday: number;
  openProblems: number;
  medicalCare: number;
  herd: { total: number; milking: number; calves: number };
  fodder: { id: string; name: string; quantity: number; unit: string; daysLeft: number }[];
  ledgerOutstanding: number;
  stories: OwnerStory[];
  activity: OwnerActivity[];
  attention: { id: string; title: string; subtitle: string; href: string }[];
  milkByCow: { cowId: string; name: string; litres: number }[];
};

export async function getOwnerDashboard(displayName: string, farmId = DEFAULT_FARM_ID): Promise<OwnerDashboard> {
  const dateKey = farmDateKey();
  await ensureOwnerLookups(farmId);

  const [farm, board, milk, finance, herd, problemRows, stories, fodder, ledger, milkByCow, medicalCare] =
    await Promise.all([
      getFarmSettings(farmId),
      listFarmOpsBoard(dateKey, farmId),
      getFarmMilkDaySummary(dateKey, farmId),
      getFinanceSummary(farmId),
      listHerd(farmId),
      listProblems(farmId),
      listOwnerStories(dateKey, farmId),
      listFodder(farmId),
      getLedgerSummary(farmId),
      listMilkByCow(dateKey, farmId),
      countOpenMedical(farmId),
    ]);

  const now = Date.now();
  const doneTasks = board.filter((task) => doneStatus(task.status));
  const overdueTasks = board.filter(
    (task) => !doneStatus(task.status) && (task.status === "OVERDUE" || now > new Date(task.graceUntilAt).getTime()),
  );
  const pending = board.length - doneTasks.length;
  const workerIds = new Set(board.flatMap((task) => task.assignees.map((person) => person.userId)));
  const openProblems = problemRows.filter((row) => row.status === "OPEN");
  const income = milk.dailyTotal * farm.milkRatePerLitre;
  const expenses = finance.todayApprovedTotal;

  const attention = [
    ...overdueTasks.map((task) => ({
      id: `task-${task.id}`,
      title: task.name,
      subtitle: task.assignees.map((person) => person.displayName).join(", ") || "Unassigned",
      href: `/admin/board/${task.id}`,
    })),
    ...openProblems.slice(0, 6).map((problem) => ({
      id: `problem-${problem.id}`,
      title: problem.type,
      subtitle: [problem.reporterName, problem.locationText, problem.cowName].filter(Boolean).join(" · "),
      href: `/admin/problems/${problem.id}`,
    })),
  ];

  const activity: OwnerActivity[] = [
    ...doneTasks.slice(0, 8).map((task) => ({
      id: `task-${task.id}`,
      at: task.dueStartAt,
      title: task.name,
      subtitle: task.assignees.map((person) => person.displayName).join(", ") || "Unassigned",
      href: `/admin/board/${task.id}`,
      kind: "task" as const,
    })),
    ...problemRows.slice(0, 6).map((problem) => ({
      id: `problem-${problem.id}`,
      at: problem.createdAt,
      title: problem.type,
      subtitle: [problem.reporterName, problem.locationText].filter(Boolean).join(" · "),
      href: `/admin/problems/${problem.id}`,
      kind: "problem" as const,
    })),
    ...milkByCow.slice(0, 6).map((row) => ({
      id: `milk-${row.cowId}`,
      at: new Date().toISOString(),
      title: `${row.litres.toFixed(1)} L`,
      subtitle: row.name,
      href: `/admin/herd/${row.cowId}`,
      kind: "milk" as const,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 10);

  return {
    greetingKey: greetingKey(),
    dateLabel: farmDayLabel(dateKey),
    farmName: farm.name,
    displayName,
    milkRate: farm.milkRatePerLitre,
    litres: milk.dailyTotal,
    income,
    expenses,
    balance: income - expenses,
    done: doneTasks.length,
    total: board.length,
    pending,
    overdue: overdueTasks.length,
    workersAssigned: workerIds.size,
    photosToday: stories.length,
    openProblems: openProblems.length,
    medicalCare,
    herd: {
      total: herd.length,
      milking: herd.filter((cow) => cow.kind === "milking").length,
      calves: herd.filter((cow) => cow.kind === "calf").length,
    },
    fodder,
    ledgerOutstanding: ledger.outstanding,
    stories,
    activity,
    attention,
    milkByCow,
  };
}

async function countOpenMedical(farmId: string) {
  try {
    const db = getDb();
    const row = await db
      .select({ count: sql<number>`count(*)` })
      .from(cowMedicalRecords)
      .where(and(eq(cowMedicalRecords.farmId, farmId), eq(cowMedicalRecords.status, "OPEN")))
      .get();
    return Number(row?.count ?? 0);
  } catch {
    return 0;
  }
}

export async function listMilkByCow(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const rows = await db
    .select({
      cowId: cows.id,
      name: cows.name,
      litres: sql<number>`coalesce(sum(${milkEntries.litres}), 0)`.mapWith(Number),
    })
    .from(milkEntries)
    .innerJoin(milkSessions, eq(milkEntries.sessionId, milkSessions.id))
    .innerJoin(cows, eq(milkEntries.cowId, cows.id))
    .where(and(eq(milkSessions.farmId, farmId), eq(milkSessions.farmDate, dateKey)))
    .groupBy(cows.id, cows.name)
    .orderBy(desc(sql`sum(${milkEntries.litres})`))
    .all();
  return rows.filter((row) => row.litres > 0);
}

export async function recordOwnerExpense(input: {
  userId: string;
  amount: number;
  description: string;
  farmId?: string;
}) {
  const amount = Number(input.amount);
  const description = input.description.trim();
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("errors.finance.invalidAmount");
  if (description.length < 2) throw new Error("errors.finance.descriptionRequired");
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const db = getDb();
  let category = await db
    .select()
    .from(expenseCategories)
    .where(and(eq(expenseCategories.farmId, farmId), eq(expenseCategories.isActive, true)))
    .orderBy(asc(expenseCategories.sortOrder))
    .get();
  if (!category) {
    const id = crypto.randomUUID();
    await db.insert(expenseCategories).values({
      id,
      farmId,
      code: "GENERAL",
      name: "General",
      isActive: true,
      sortOrder: 1,
    });
    category = await db.select().from(expenseCategories).where(eq(expenseCategories.id, id)).get();
  }
  if (!category) throw new Error("errors.finance.invalidCategory");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const today = farmDateKey();
  await db.insert(expenses).values({
    id,
    farmId,
    categoryId: category.id,
    presetId: null,
    submittedBy: input.userId,
    amount,
    expenseDate: today,
    description,
    status: "APPROVED",
    decidedBy: input.userId,
    decidedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await writeAuditLog({
    farmId,
    actorId: input.userId,
    event: "expense.approved",
    entityType: "expense",
    entityId: id,
    after: { amount, description, expenseDate: today },
  });
  return id;
}

export async function assignAdHocTask(input: {
  name: string;
  category: string;
  workerId?: string;
  cowId?: string;
  date: string;
  time: string;
  note?: string;
  farmId?: string;
}) {
  const name = input.name.trim();
  if (name.length < 2) throw new Error("errors.tasks.templateFieldsRequired");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("errors.finance.invalidDate");
  if (!/^\d{2}:\d{2}$/.test(input.time)) throw new Error("errors.tasks.templateFieldsRequired");
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const db = getDb();
  const code = ASSIGN_CATEGORY[input.category] ?? "GENERAL";
  let category = await db
    .select()
    .from(taskCategories)
    .where(and(eq(taskCategories.farmId, farmId), eq(taskCategories.code, code)))
    .get();
  if (!category) {
    category = await db
      .select()
      .from(taskCategories)
      .where(and(eq(taskCategories.farmId, farmId), eq(taskCategories.isActive, true)))
      .orderBy(asc(taskCategories.sortOrder))
      .get();
  }
  if (!category) throw new Error("errors.tasks.categoryNotFound");

  let assigneeType: "USER" | "ROLE" = "USER";
  let assigneeId: string | undefined;
  if (input.workerId) {
    assigneeType = "USER";
    assigneeId = input.workerId;
  } else {
    const employeeRole = await db.select().from(roles).where(eq(roles.code, "EMPLOYEE")).get();
    if (employeeRole) {
      assigneeType = "ROLE";
      assigneeId = employeeRole.id;
    }
  }

  const [hour, minute] = input.time.split(":").map(Number);
  const endMinute = (minute ?? 0) + 60;
  const endHour = (hour ?? 0) + Math.floor(endMinute / 60);
  const windowEnd = `${String(endHour % 24).padStart(2, "0")}:${String(endMinute % 60).padStart(2, "0")}`;

  const scopeType: TaskScope = input.cowId ? "COW" : "GENERAL";
  await createTemplate({
    name,
    categoryId: category.id,
    instructions: input.note?.trim() || undefined,
    scopeType,
    scopeId: input.cowId || undefined,
    assigneeType,
    assigneeId,
    proofType: "NONE",
    scheduleType: "ONE_TIME",
    windowStart: input.time,
    windowEnd,
    startDate: input.date,
    endDate: input.date,
    graceMinutes: 30,
    horizonWeeks: 1,
    farmId,
  });
}

export async function listAssignedToday(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  const board = await listFarmOpsBoard(dateKey, farmId);
  return board.filter((task) => {
    const createdToday = inFarmDay(task.dueStartAt, dateKey);
    return createdToday;
  });
}

export async function listFodder(farmId = DEFAULT_FARM_ID) {
  try {
    const db = getDb();
    return db
      .select({
        id: fodderItems.id,
        name: fodderItems.name,
        quantity: fodderItems.quantity,
        unit: fodderItems.unit,
        daysLeft: fodderItems.daysLeft,
      })
      .from(fodderItems)
      .where(eq(fodderItems.farmId, farmId))
      .orderBy(asc(fodderItems.sortOrder), asc(fodderItems.name))
      .all();
  } catch {
    return [];
  }
}

export async function upsertFodderItem(input: {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  daysLeft: number;
  farmId?: string;
}) {
  const name = input.name.trim();
  if (name.length < 2) throw new Error("errors.worker.noteRequired");
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const db = getDb();
  const now = new Date().toISOString();
  if (input.id) {
    await db
      .update(fodderItems)
      .set({
        name,
        quantity: Math.max(0, input.quantity),
        unit: input.unit.trim() || "kg",
        daysLeft: Math.max(0, Math.trunc(input.daysLeft)),
        updatedAt: now,
      })
      .where(and(eq(fodderItems.id, input.id), eq(fodderItems.farmId, farmId)));
    return input.id;
  }
  const existing = await listFodder(farmId);
  const id = crypto.randomUUID();
  await db.insert(fodderItems).values({
    id,
    farmId,
    name,
    quantity: Math.max(0, input.quantity),
    unit: input.unit.trim() || "kg",
    daysLeft: Math.max(0, Math.trunc(input.daysLeft)),
    sortOrder: existing.length + 1,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

export async function deleteFodderItem(id: string, farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  await db.delete(fodderItems).where(and(eq(fodderItems.id, id), eq(fodderItems.farmId, farmId)));
}

export type LedgerBuyer = {
  id: string;
  name: string;
  sold: number;
  received: number;
  balance: number;
};

export async function getLedgerSummary(farmId = DEFAULT_FARM_ID) {
  try {
    const buyers = await listLedgerBuyers(farmId);
    const outstanding = buyers.reduce((sum, buyer) => sum + Math.max(0, buyer.balance), 0);
    return { buyers, outstanding };
  } catch {
    return { buyers: [] as LedgerBuyer[], outstanding: 0 };
  }
}

export async function listLedgerBuyers(farmId = DEFAULT_FARM_ID): Promise<LedgerBuyer[]> {
  const db = getDb();
  const buyers = await db
    .select()
    .from(milkBuyers)
    .where(eq(milkBuyers.farmId, farmId))
    .orderBy(asc(milkBuyers.name))
    .all();
  if (buyers.length === 0) return [];
  const entries = await db
    .select()
    .from(milkLedgerEntries)
    .where(eq(milkLedgerEntries.farmId, farmId))
    .all();
  return buyers.map((buyer) => {
    const rows = entries.filter((entry) => entry.buyerId === buyer.id);
    const sold = rows.filter((row) => row.kind === "SALE").reduce((sum, row) => sum + row.amount, 0);
    const received = rows.filter((row) => row.kind === "PAYMENT").reduce((sum, row) => sum + row.amount, 0);
    return { id: buyer.id, name: buyer.name, sold, received, balance: sold - received };
  });
}

export async function getLedgerBuyer(buyerId: string, farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const buyer = await db
    .select()
    .from(milkBuyers)
    .where(and(eq(milkBuyers.id, buyerId), eq(milkBuyers.farmId, farmId)))
    .get();
  if (!buyer) return null;
  const entries = await db
    .select()
    .from(milkLedgerEntries)
    .where(eq(milkLedgerEntries.buyerId, buyerId))
    .orderBy(desc(milkLedgerEntries.recordedAt))
    .all();
  const sold = entries.filter((row) => row.kind === "SALE").reduce((sum, row) => sum + row.amount, 0);
  const received = entries.filter((row) => row.kind === "PAYMENT").reduce((sum, row) => sum + row.amount, 0);
  return { ...buyer, entries, sold, received, balance: sold - received };
}

async function findOrCreateBuyer(name: string, farmId: string) {
  const trimmed = name.trim();
  if (trimmed.length < 2) throw new Error("errors.worker.noteRequired");
  const db = getDb();
  const existing = await db
    .select()
    .from(milkBuyers)
    .where(and(eq(milkBuyers.farmId, farmId), eq(milkBuyers.name, trimmed)))
    .get();
  if (existing) return existing;
  const id = crypto.randomUUID();
  await db.insert(milkBuyers).values({ id, farmId, name: trimmed });
  return { id, farmId, name: trimmed, createdAt: new Date().toISOString() };
}

export async function recordLedgerSale(input: {
  userId: string;
  buyerName: string;
  litres: number;
  rate: number;
  farmId?: string;
}) {
  const litres = Number(input.litres);
  const rate = Number(input.rate);
  if (!Number.isFinite(litres) || litres <= 0) throw new Error("errors.milk.invalidLitres");
  if (!Number.isFinite(rate) || rate <= 0) throw new Error("errors.finance.invalidAmount");
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const buyer = await findOrCreateBuyer(input.buyerName, farmId);
  const amount = Math.round(litres * rate * 100) / 100;
  const db = getDb();
  await db.insert(milkLedgerEntries).values({
    id: crypto.randomUUID(),
    farmId,
    buyerId: buyer.id,
    kind: "SALE",
    litres,
    rate,
    amount,
    recordedBy: input.userId,
    recordedAt: new Date().toISOString(),
  });
  return buyer.id;
}

export async function recordLedgerPayment(input: {
  userId: string;
  buyerName: string;
  amount: number;
  farmId?: string;
}) {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("errors.finance.invalidAmount");
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  const buyer = await findOrCreateBuyer(input.buyerName, farmId);
  const db = getDb();
  await db.insert(milkLedgerEntries).values({
    id: crypto.randomUUID(),
    farmId,
    buyerId: buyer.id,
    kind: "PAYMENT",
    litres: 0,
    rate: 0,
    amount,
    recordedBy: input.userId,
    recordedAt: new Date().toISOString(),
  });
  return buyer.id;
}

export async function getOwnerTask(taskId: string, farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const task = await db
    .select()
    .from(taskInstances)
    .where(and(eq(taskInstances.id, taskId), eq(taskInstances.farmId, farmId)))
    .get();
  if (!task) return null;
  const board = await listFarmOpsBoard(farmDateKey(new Date(task.dueStartAt)), farmId);
  return board.find((row) => row.id === taskId) ?? {
    id: task.id,
    name: task.name,
    instructions: task.instructions,
    categoryName: task.categoryName,
    status: task.status,
    dueStartAt: task.dueStartAt,
    dueEndAt: task.dueEndAt,
    graceUntilAt: task.graceUntilAt,
    proofType: task.proofType,
    assignees: [],
    proofId: null,
  };
}

export async function getOwnerProblem(problemId: string, farmId = DEFAULT_FARM_ID) {
  const rows = await listProblems(farmId);
  return rows.find((row) => row.id === problemId) ?? null;
}

export { listAssignableEmployees };
