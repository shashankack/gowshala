import { and, eq, gte, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { employeeRequests, expenses, taskInstances } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";
import { addFarmDays, farmDateKey, farmLocalToUtc, listFarmDateKeys } from "@/lib/formatting/farm-time";
import { getFarmMilkDaySummary, getFarmMilkTrend } from "@/server/milk/service";
import { getExpenseSpend, getFinanceSummary } from "@/server/finance/service";
import { listInstancesForFarmDate } from "@/server/tasks/service";

export async function getOpsDayReport(dateKey = farmDateKey(), farmId = DEFAULT_FARM_ID) {
  const tasks = await listInstancesForFarmDate(dateKey, farmId);
  const counts = {
    scheduled: 0,
    assigned: 0,
    inProgress: 0,
    completed: 0,
    verified: 0,
    overdue: 0,
    cancelled: 0,
    other: 0,
  };

  for (const task of tasks) {
    switch (task.status) {
      case "SCHEDULED":
        counts.scheduled += 1;
        break;
      case "ASSIGNED":
        counts.assigned += 1;
        break;
      case "IN_PROGRESS":
        counts.inProgress += 1;
        break;
      case "COMPLETED":
        counts.completed += 1;
        break;
      case "VERIFIED":
        counts.verified += 1;
        break;
      case "OVERDUE":
        counts.overdue += 1;
        break;
      case "CANCELLED":
        counts.cancelled += 1;
        break;
      default:
        counts.other += 1;
    }
  }

  const done = counts.completed + counts.verified;
  return {
    dateKey,
    total: tasks.length,
    done,
    pending: tasks.length - done - counts.cancelled,
    counts,
  };
}

export async function getMilkReport(farmId = DEFAULT_FARM_ID, dateKey = farmDateKey()) {
  const [todaySummary, trend7, trend30] = await Promise.all([
    getFarmMilkDaySummary(dateKey, farmId),
    getFarmMilkTrend(7, farmId, dateKey),
    getFarmMilkTrend(30, farmId, dateKey),
  ]);

  const morningLitres = todaySummary.morning?.totalLitres ?? 0;
  const eveningLitres = todaySummary.evening?.totalLitres ?? 0;
  const sum = (rows: { totalLitres: number }[]) =>
    rows.reduce((acc, row) => acc + row.totalLitres, 0);

  return {
    dateKey,
    morningLitres,
    eveningLitres,
    dailyTotal: todaySummary.dailyTotal,
    sessionCount: todaySummary.sessions.length,
    trend7,
    trend30,
    total7: sum(trend7),
    total30: sum(trend30),
  };
}

export async function getFinanceReport(farmId = DEFAULT_FARM_ID) {
  const today = farmDateKey();
  const start7 = addFarmDays(today, -6);
  const start30 = addFarmDays(today, -29);
  const db = getDb();

  const [summary, approved7, approved30, requestsApproved30, spend] = await Promise.all([
    getFinanceSummary(farmId),
    db
      .select({
        total: sql<number>`coalesce(sum(${expenses.amount}), 0)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(expenses)
      .where(
        and(
          eq(expenses.farmId, farmId),
          eq(expenses.status, "APPROVED"),
          gte(expenses.expenseDate, start7),
        ),
      )
      .get(),
    db
      .select({
        total: sql<number>`coalesce(sum(${expenses.amount}), 0)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(expenses)
      .where(
        and(
          eq(expenses.farmId, farmId),
          eq(expenses.status, "APPROVED"),
          gte(expenses.expenseDate, start30),
        ),
      )
      .get(),
    db
      .select({
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(employeeRequests)
      .where(
        and(
          eq(employeeRequests.farmId, farmId),
          eq(employeeRequests.status, "APPROVED"),
          gte(employeeRequests.decidedAt, farmLocalToUtc(start30, "00:00").toISOString()),
        ),
      )
      .get(),
    getExpenseSpend(30, farmId),
  ]);

  return {
    dateKey: today,
    pendingExpenses: summary.pendingExpenseCount,
    pendingRequests: summary.pendingRequestCount,
    todayApprovedTotal: summary.todayApprovedTotal,
    approved7Total: approved7?.total ?? 0,
    approved7Count: approved7?.count ?? 0,
    approved30Total: approved30?.total ?? 0,
    approved30Count: approved30?.count ?? 0,
    requestsApproved30: requestsApproved30?.count ?? 0,
    daily: spend.daily,
    byCategory: spend.byCategory,
  };
}

export async function getReportsDashboard(farmId = DEFAULT_FARM_ID) {
  const [ops, milk, finance] = await Promise.all([
    getOpsDayReport(farmDateKey(), farmId),
    getMilkReport(farmId),
    getFinanceReport(farmId),
  ]);
  return { ops, milk, finance };
}

/** Lightweight completion rate over last N farm days (by dueStartAt day). */
export async function getOpsCompletionTrend(days = 7, farmId = DEFAULT_FARM_ID, endKey = farmDateKey()) {
  const start = addFarmDays(endKey, -(days - 1));
  const keys = listFarmDateKeys(start, days - 1);
  const db = getDb();
  const rangeStart = farmLocalToUtc(start, "00:00").toISOString();
  const rangeEnd = farmLocalToUtc(addFarmDays(endKey, 1), "00:00").toISOString();

  const rows = await db
    .select({
      dueStartAt: taskInstances.dueStartAt,
      status: taskInstances.status,
    })
    .from(taskInstances)
    .where(
      and(
        eq(taskInstances.farmId, farmId),
        gte(taskInstances.dueStartAt, rangeStart),
        sql`${taskInstances.dueStartAt} < ${rangeEnd}`,
      ),
    )
    .all();

  const byDay = new Map<string, { total: number; done: number }>();
  for (const key of keys) byDay.set(key, { total: 0, done: 0 });

  for (const row of rows) {
    const day = farmDateKey(new Date(row.dueStartAt));
    const bucket = byDay.get(day);
    if (!bucket) continue;
    bucket.total += 1;
    if (row.status === "COMPLETED" || row.status === "VERIFIED") bucket.done += 1;
  }

  return keys.map((dateKey) => {
    const bucket = byDay.get(dateKey) ?? { total: 0, done: 0 };
    return {
      dateKey,
      total: bucket.total,
      done: bucket.done,
      rate: bucket.total === 0 ? 0 : Math.round((bucket.done / bucket.total) * 100),
    };
  });
}
