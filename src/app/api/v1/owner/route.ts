import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requireOwner } from "@/server/permissions/check";
import {
  assignAdHocTask,
  deleteFodderItem,
  getFarmSettings,
  getLedgerBuyer,
  getLedgerSummary,
  getOwnerDashboard,
  getOwnerProblem,
  getOwnerTask,
  listAssignedToday,
  listFodder,
  listLedgerBuyers,
  listMilkByCow,
  listOwnerBoard,
  listOwnerStories,
  recordLedgerPayment,
  recordLedgerSale,
  recordOwnerExpense,
  setMilkRate,
  upsertFodderItem,
} from "@/server/owner/service";
import { listAssignableEmployees } from "@/server/tasks/service";

export async function GET(request: Request) {
  try {
    const user = await requireOwner();
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "dashboard";
    const id = url.searchParams.get("id");

    switch (view) {
      case "dashboard":
        return jsonOk({ data: await getOwnerDashboard(user.displayName) });
      case "board":
        return jsonOk({ data: await listOwnerBoard() });
      case "stories":
        return jsonOk({ data: await listOwnerStories() });
      case "settings":
        return jsonOk({ data: await getFarmSettings() });
      case "fodder":
        return jsonOk({ data: await listFodder() });
      case "ledger":
        return jsonOk({
          summary: await getLedgerSummary(),
          buyers: await listLedgerBuyers(),
        });
      case "ledgerBuyer":
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getLedgerBuyer(id) });
      case "task":
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getOwnerTask(id) });
      case "problem":
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getOwnerProblem(id) });
      case "milkByCow":
        return jsonOk({ data: await listMilkByCow() });
      case "assignedToday":
        return jsonOk({ data: await listAssignedToday() });
      case "assignable":
        return jsonOk({ data: await listAssignableEmployees() });
      default:
        return jsonError(new Error(`Unknown view: ${view}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assignTask"),
    name: z.string(),
    category: z.string().optional(),
    workerId: z.string().optional(),
    cowId: z.string().optional(),
    date: z.string(),
    time: z.string(),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal("addExpense"),
    amount: z.coerce.number(),
    description: z.string(),
  }),
  z.object({
    action: z.literal("setMilkRate"),
    rate: z.coerce.number(),
  }),
  z.object({
    action: z.literal("saveFodder"),
    id: z.string().optional(),
    name: z.string(),
    quantity: z.coerce.number(),
    unit: z.string().optional(),
    daysLeft: z.coerce.number(),
  }),
  z.object({
    action: z.literal("removeFodder"),
    id: z.string(),
  }),
  z.object({
    action: z.literal("recordSale"),
    buyerName: z.string(),
    litres: z.coerce.number(),
    rate: z.coerce.number(),
  }),
  z.object({
    action: z.literal("recordPayment"),
    buyerName: z.string(),
    amount: z.coerce.number(),
  }),
]);

export async function POST(request: Request) {
  try {
    const user = await requireOwner();
    const parsed = actionSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError(new Error("Invalid payload"));

    const body = parsed.data;
    switch (body.action) {
      case "assignTask":
        await assignAdHocTask({
          name: body.name,
          category: body.category ?? "general",
          workerId: body.workerId,
          cowId: body.cowId,
          date: body.date,
          time: body.time,
          note: body.note ?? "",
        });
        return jsonOk({ ok: true });
      case "addExpense": {
        const id = await recordOwnerExpense({
          userId: user.id,
          amount: body.amount,
          description: body.description,
        });
        return jsonOk({ ok: true, id });
      }
      case "setMilkRate":
        await setMilkRate(body.rate);
        return jsonOk({ ok: true });
      case "saveFodder": {
        const id = await upsertFodderItem({
          id: body.id,
          name: body.name,
          quantity: body.quantity,
          unit: body.unit ?? "kg",
          daysLeft: body.daysLeft,
        });
        return jsonOk({ ok: true, id });
      }
      case "removeFodder":
        await deleteFodderItem(body.id);
        return jsonOk({ ok: true });
      case "recordSale": {
        const buyerId = await recordLedgerSale({
          userId: user.id,
          buyerName: body.buyerName,
          litres: body.litres,
          rate: body.rate,
        });
        return jsonOk({ ok: true, buyerId });
      }
      case "recordPayment": {
        const buyerId = await recordLedgerPayment({
          userId: user.id,
          buyerName: body.buyerName,
          amount: body.amount,
        });
        return jsonOk({ ok: true, buyerId });
      }
    }
  } catch (error) {
    return jsonError(error);
  }
}
