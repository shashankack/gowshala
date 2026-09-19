import { and, asc, desc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import {
  employeeRequests,
  expenseCategories,
  expenses,
  requestTypes,
  users,
} from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import type { RequestPriority } from "@/lib/constants/finance";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { writeAuditLog } from "@/server/audit/service";

function assertAmount(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
    throw new Error("errors.finance.invalidAmount");
  }
  return Math.round(amount * 100) / 100;
}

export async function listExpenseCategories(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(expenseCategories)
    .where(and(eq(expenseCategories.farmId, farmId), eq(expenseCategories.isActive, true)))
    .orderBy(asc(expenseCategories.sortOrder), asc(expenseCategories.name))
    .all();
}

export async function listRequestTypes(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(requestTypes)
    .where(and(eq(requestTypes.farmId, farmId), eq(requestTypes.isActive, true)))
    .orderBy(asc(requestTypes.sortOrder), asc(requestTypes.name))
    .all();
}

export async function ensureFinanceLookups(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  const existingCats = await listExpenseCategories(farmId);
  if (existingCats.length === 0) {
    const cats = [
      ["FEED", "Feed", 1],
      ["VETERINARY", "Veterinary", 2],
      ["DIESEL", "Diesel", 3],
      ["MAINTENANCE", "Maintenance", 4],
      ["TRANSPORT", "Transport", 5],
      ["EQUIPMENT", "Equipment", 6],
      ["OTHER", "Other", 7],
    ] as const;
    for (const [code, name, sortOrder] of cats) {
      await db.insert(expenseCategories).values({
        id: crypto.randomUUID(),
        farmId,
        code,
        name,
        isActive: true,
        sortOrder,
      });
    }
  }

  const existingTypes = await listRequestTypes(farmId);
  if (existingTypes.length === 0) {
    const types = [
      ["PURCHASE", "Purchase", 1],
      ["MEDICINE", "Medicine", 2],
      ["REPAIR", "Repair", 3],
      ["EQUIPMENT", "Equipment", 4],
      ["CASH_ADVANCE", "Cash advance", 5],
      ["TRANSPORT", "Transport", 6],
      ["LEAVE", "Leave", 7],
      ["MATERIAL", "Material", 8],
      ["OTHER", "Other", 9],
    ] as const;
    for (const [code, name, sortOrder] of types) {
      await db.insert(requestTypes).values({
        id: crypto.randomUUID(),
        farmId,
        code,
        name,
        isActive: true,
        sortOrder,
      });
    }
  }
}

export async function createExpense(input: {
  userId: string;
  categoryId: string;
  amount: number;
  expenseDate: string;
  description: string;
  farmId?: string;
}) {
  const amount = assertAmount(input.amount);
  const description = input.description.trim();
  if (description.length < 3) throw new Error("errors.finance.descriptionRequired");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.expenseDate)) {
    throw new Error("errors.finance.invalidDate");
  }

  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  await ensureFinanceLookups(farmId);
  const category = await db
    .select()
    .from(expenseCategories)
    .where(and(eq(expenseCategories.id, input.categoryId), eq(expenseCategories.farmId, farmId)))
    .get();
  if (!category?.isActive) throw new Error("errors.finance.invalidCategory");

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(expenses).values({
    id,
    farmId,
    categoryId: input.categoryId,
    submittedBy: input.userId,
    amount,
    expenseDate: input.expenseDate,
    description,
    status: "SUBMITTED",
    createdAt: now,
    updatedAt: now,
  });
  const row = await db.select().from(expenses).where(eq(expenses.id, id)).get();
  await writeAuditLog({
    farmId,
    actorId: input.userId,
    event: "expense.submitted",
    entityType: "expense",
    entityId: id,
    after: { amount, expenseDate: input.expenseDate, description, categoryId: input.categoryId },
  });
  return row;
}

export async function createEmployeeRequest(input: {
  userId: string;
  typeId: string;
  title: string;
  description: string;
  amount?: number | null;
  priority?: RequestPriority;
  farmId?: string;
}) {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 2) throw new Error("errors.finance.titleRequired");
  if (description.length < 3) throw new Error("errors.finance.descriptionRequired");

  const amount =
    input.amount == null || Number(input.amount) === 0 ? null : assertAmount(Number(input.amount));

  const db = getDb();
  const farmId = input.farmId ?? DEFAULT_FARM_ID;
  await ensureFinanceLookups(farmId);
  const type = await db
    .select()
    .from(requestTypes)
    .where(and(eq(requestTypes.id, input.typeId), eq(requestTypes.farmId, farmId)))
    .get();
  if (!type?.isActive) throw new Error("errors.finance.invalidRequestType");

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(employeeRequests).values({
    id,
    farmId,
    typeId: input.typeId,
    submittedBy: input.userId,
    title,
    description,
    amount,
    priority: input.priority ?? "NORMAL",
    status: "SUBMITTED",
    createdAt: now,
    updatedAt: now,
  });
  const row = await db.select().from(employeeRequests).where(eq(employeeRequests.id, id)).get();
  await writeAuditLog({
    farmId,
    actorId: input.userId,
    event: "request.submitted",
    entityType: "request",
    entityId: id,
    after: {
      title,
      description,
      amount,
      priority: input.priority ?? "NORMAL",
      typeId: input.typeId,
    },
  });
  return row;
}

async function decideExpense(input: {
  expenseId: string;
  deciderId: string;
  decision: "APPROVED" | "REJECTED";
  note?: string;
}) {
  const db = getDb();
  const row = await db.select().from(expenses).where(eq(expenses.id, input.expenseId)).get();
  if (!row) throw new Error("errors.finance.expenseNotFound");
  if (row.status !== "SUBMITTED") throw new Error("errors.finance.alreadyDecided");

  const now = new Date().toISOString();
  await db
    .update(expenses)
    .set({
      status: input.decision,
      decidedBy: input.deciderId,
      decidedAt: now,
      decisionNote: input.note?.trim() || null,
      updatedAt: now,
    })
    .where(eq(expenses.id, input.expenseId));
  const updated = await db.select().from(expenses).where(eq(expenses.id, input.expenseId)).get();
  await writeAuditLog({
    farmId: row.farmId,
    actorId: input.deciderId,
    event: input.decision === "APPROVED" ? "expense.approved" : "expense.rejected",
    entityType: "expense",
    entityId: input.expenseId,
    before: { status: row.status, amount: row.amount },
    after: { status: input.decision, decisionNote: input.note?.trim() || null },
  });
  return updated;
}

export async function approveExpense(expenseId: string, deciderId: string, note?: string) {
  return decideExpense({ expenseId, deciderId, decision: "APPROVED", note });
}

export async function rejectExpense(expenseId: string, deciderId: string, note?: string) {
  return decideExpense({ expenseId, deciderId, decision: "REJECTED", note });
}

async function decideRequest(input: {
  requestId: string;
  deciderId: string;
  decision: "APPROVED" | "REJECTED";
  note?: string;
}) {
  const db = getDb();
  const row = await db
    .select()
    .from(employeeRequests)
    .where(eq(employeeRequests.id, input.requestId))
    .get();
  if (!row) throw new Error("errors.finance.requestNotFound");
  if (row.status !== "SUBMITTED") throw new Error("errors.finance.alreadyDecided");

  const now = new Date().toISOString();
  await db
    .update(employeeRequests)
    .set({
      status: input.decision,
      decidedBy: input.deciderId,
      decidedAt: now,
      decisionNote: input.note?.trim() || null,
      updatedAt: now,
    })
    .where(eq(employeeRequests.id, input.requestId));
  const updated = await db
    .select()
    .from(employeeRequests)
    .where(eq(employeeRequests.id, input.requestId))
    .get();
  await writeAuditLog({
    farmId: row.farmId,
    actorId: input.deciderId,
    event: input.decision === "APPROVED" ? "request.approved" : "request.rejected",
    entityType: "request",
    entityId: input.requestId,
    before: { status: row.status, title: row.title },
    after: { status: input.decision, decisionNote: input.note?.trim() || null },
  });
  return updated;
}

export async function approveRequest(requestId: string, deciderId: string, note?: string) {
  return decideRequest({ requestId, deciderId, decision: "APPROVED", note });
}

export async function rejectRequest(requestId: string, deciderId: string, note?: string) {
  return decideRequest({ requestId, deciderId, decision: "REJECTED", note });
}

export async function listExpensesForUser(userId: string, farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      expenseDate: expenses.expenseDate,
      description: expenses.description,
      status: expenses.status,
      decisionNote: expenses.decisionNote,
      createdAt: expenses.createdAt,
      categoryName: expenseCategories.name,
      categoryCode: expenseCategories.code,
    })
    .from(expenses)
    .innerJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
    .where(and(eq(expenses.farmId, farmId), eq(expenses.submittedBy, userId)))
    .orderBy(desc(expenses.createdAt))
    .all();
}

export async function listRequestsForUser(userId: string, farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: employeeRequests.id,
      title: employeeRequests.title,
      description: employeeRequests.description,
      amount: employeeRequests.amount,
      priority: employeeRequests.priority,
      status: employeeRequests.status,
      decisionNote: employeeRequests.decisionNote,
      createdAt: employeeRequests.createdAt,
      typeName: requestTypes.name,
      typeCode: requestTypes.code,
    })
    .from(employeeRequests)
    .innerJoin(requestTypes, eq(employeeRequests.typeId, requestTypes.id))
    .where(and(eq(employeeRequests.farmId, farmId), eq(employeeRequests.submittedBy, userId)))
    .orderBy(desc(employeeRequests.createdAt))
    .all();
}

export async function listPendingExpenses(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      expenseDate: expenses.expenseDate,
      description: expenses.description,
      status: expenses.status,
      createdAt: expenses.createdAt,
      categoryName: expenseCategories.name,
      submitterName: users.displayName,
      submittedBy: expenses.submittedBy,
    })
    .from(expenses)
    .innerJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
    .innerJoin(users, eq(expenses.submittedBy, users.id))
    .where(and(eq(expenses.farmId, farmId), eq(expenses.status, "SUBMITTED")))
    .orderBy(asc(expenses.createdAt))
    .all();
}

export async function listPendingRequests(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select({
      id: employeeRequests.id,
      title: employeeRequests.title,
      description: employeeRequests.description,
      amount: employeeRequests.amount,
      priority: employeeRequests.priority,
      status: employeeRequests.status,
      createdAt: employeeRequests.createdAt,
      typeName: requestTypes.name,
      submitterName: users.displayName,
      submittedBy: employeeRequests.submittedBy,
    })
    .from(employeeRequests)
    .innerJoin(requestTypes, eq(employeeRequests.typeId, requestTypes.id))
    .innerJoin(users, eq(employeeRequests.submittedBy, users.id))
    .where(and(eq(employeeRequests.farmId, farmId), eq(employeeRequests.status, "SUBMITTED")))
    .orderBy(asc(employeeRequests.createdAt))
    .all();
}

export async function listRecentFinanceDecisions(farmId = DEFAULT_FARM_ID, limit = 20) {
  const db = getDb();
  const decidedExpenses = await db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      description: expenses.description,
      status: expenses.status,
      decidedAt: expenses.decidedAt,
      categoryName: expenseCategories.name,
      submitterName: users.displayName,
    })
    .from(expenses)
    .innerJoin(expenseCategories, eq(expenses.categoryId, expenseCategories.id))
    .innerJoin(users, eq(expenses.submittedBy, users.id))
    .where(eq(expenses.farmId, farmId))
    .orderBy(desc(expenses.updatedAt))
    .limit(limit)
    .all();

  const decidedRequests = await db
    .select({
      id: employeeRequests.id,
      title: employeeRequests.title,
      amount: employeeRequests.amount,
      status: employeeRequests.status,
      decidedAt: employeeRequests.decidedAt,
      typeName: requestTypes.name,
      submitterName: users.displayName,
    })
    .from(employeeRequests)
    .innerJoin(requestTypes, eq(employeeRequests.typeId, requestTypes.id))
    .innerJoin(users, eq(employeeRequests.submittedBy, users.id))
    .where(eq(employeeRequests.farmId, farmId))
    .orderBy(desc(employeeRequests.updatedAt))
    .limit(limit)
    .all();

  return {
    expenses: decidedExpenses.filter((e) => e.status !== "SUBMITTED"),
    requests: decidedRequests.filter((r) => r.status !== "SUBMITTED"),
  };
}

export async function getFinanceSummary(farmId = DEFAULT_FARM_ID) {
  const today = farmDateKey();
  const [pendingExpenses, pendingRequests] = await Promise.all([
    listPendingExpenses(farmId),
    listPendingRequests(farmId),
  ]);

  const db = getDb();
  const todayApproved = await db
    .select()
    .from(expenses)
    .where(
      and(
        eq(expenses.farmId, farmId),
        eq(expenses.status, "APPROVED"),
        eq(expenses.expenseDate, today),
      ),
    )
    .all();

  const todayApprovedTotal = todayApproved.reduce((sum, row) => sum + row.amount, 0);

  return {
    pendingExpenseCount: pendingExpenses.length,
    pendingRequestCount: pendingRequests.length,
    todayApprovedTotal,
  };
}
