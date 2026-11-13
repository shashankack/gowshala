import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requireOwner, requirePermission } from "@/server/permissions/check";
import {
  approveExpense,
  approveRequest,
  createEmployeeRequest,
  createExpense,
  createExpenseCategory,
  createExpenseFromPreset,
  createExpensePreset,
  getExpenseSettings,
  getExpenseSpend,
  getFinanceSummary,
  listAllExpenseCategories,
  listExpensePresets,
  listExpensesForUser,
  listPendingExpenses,
  listPendingRequests,
  listRecentFinanceDecisions,
  listRequestTypes,
  listRequestsForUser,
  rejectExpense,
  rejectRequest,
  setExpenseCategoryActive,
  setExpenseCustomAllowed,
  setExpensePresetActive,
} from "@/server/finance/service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "mine";

    switch (view) {
      case "mine": {
        const user = await requirePermission("expense.read");
        return jsonOk({
          expenses: await listExpensesForUser(user.id),
          requests: await listRequestsForUser(user.id),
          categories: await listAllExpenseCategories(),
          presets: await listExpensePresets(),
          requestTypes: await listRequestTypes(),
          settings: await getExpenseSettings(),
        });
      }
      case "admin": {
        await requireOwner();
        return jsonOk({
          pendingExpenses: await listPendingExpenses(),
          pendingRequests: await listPendingRequests(),
          recent: await listRecentFinanceDecisions(),
          summary: await getFinanceSummary(),
          spend: await getExpenseSpend(),
          categories: await listAllExpenseCategories(),
          presets: await listExpensePresets(undefined, false),
          settings: await getExpenseSettings(),
        });
      }
      default:
        return jsonError(new Error(`Unknown view: ${view}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { action?: string } & Record<string, unknown>;
    const action = body.action;
    if (!action) return jsonError(new Error("Missing action"));

    switch (action) {
      case "createExpense": {
        const user = await requirePermission("expense.create");
        if (body.presetId) {
          const row = await createExpenseFromPreset({
            userId: user.id,
            presetId: String(body.presetId),
            expenseDate: String(body.expenseDate ?? ""),
          });
          return jsonOk({ ok: true, expense: row });
        }
        const parsed = z
          .object({
            categoryId: z.string(),
            amount: z.coerce.number(),
            description: z.string(),
            expenseDate: z.string(),
          })
          .parse(body);
        const row = await createExpense({ ...parsed, userId: user.id });
        return jsonOk({ ok: true, expense: row });
      }
      case "createRequest": {
        const user = await requirePermission("request.create");
        const row = await createEmployeeRequest({
          ...(body as Parameters<typeof createEmployeeRequest>[0]),
          userId: user.id,
        });
        return jsonOk({ ok: true, request: row });
      }
      case "decideExpense": {
        const user = await requirePermission("expense.approve");
        const id = String(body.id);
        const note = body.note != null ? String(body.note) : undefined;
        if (body.decision === "reject") await rejectExpense(id, user.id, note);
        else await approveExpense(id, user.id, note);
        return jsonOk({ ok: true });
      }
      case "decideRequest": {
        const user = await requirePermission("request.approve");
        const id = String(body.id);
        const note = body.note != null ? String(body.note) : undefined;
        if (body.decision === "reject") await rejectRequest(id, user.id, note);
        else await approveRequest(id, user.id, note);
        return jsonOk({ ok: true });
      }
      case "setCustomAllowed": {
        await requirePermission("settings.manage");
        await setExpenseCustomAllowed(Boolean(body.allowed));
        return jsonOk({ ok: true });
      }
      case "createCategory": {
        await requirePermission("settings.manage");
        const row = await createExpenseCategory(body as Parameters<typeof createExpenseCategory>[0]);
        return jsonOk({ ok: true, category: row });
      }
      case "toggleCategory": {
        await requirePermission("settings.manage");
        await setExpenseCategoryActive(String(body.id), Boolean(body.isActive));
        return jsonOk({ ok: true });
      }
      case "createPreset": {
        await requirePermission("settings.manage");
        const row = await createExpensePreset(body as Parameters<typeof createExpensePreset>[0]);
        return jsonOk({ ok: true, preset: row });
      }
      case "togglePreset": {
        await requirePermission("settings.manage");
        await setExpensePresetActive(String(body.id), Boolean(body.isActive));
        return jsonOk({ ok: true });
      }
      default:
        return jsonError(new Error(`Unknown action: ${action}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
