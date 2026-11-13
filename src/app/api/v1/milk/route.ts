import { z } from "zod";

import { MILK_SHIFTS } from "@/lib/constants/milk";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requireAnyPermission, requirePermission } from "@/server/permissions/check";
import {
  completeMilkSession,
  getFarmMilkDaySummary,
  getFarmMilkTrend,
  getMilkSession,
  listMilkSessionsForDate,
  listOpenMilkSessions,
  listSessionCowBoard,
  openMilkSession,
  reopenMilkSession,
  upsertMilkEntry,
} from "@/server/milk/service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "day";
    // Recording milk needs the open sessions, the day's total, and a session board.
    // The farm trend stays behind milk.read.
    if (view === "trend") {
      await requirePermission("milk.read");
    } else {
      await requireAnyPermission(["milk.read", "milk.create"]);
    }
    const date = url.searchParams.get("date") ?? farmDateKey();
    const id = url.searchParams.get("id");

    switch (view) {
      case "day":
        return jsonOk({
          sessions: await listMilkSessionsForDate(date),
          summary: await getFarmMilkDaySummary(date),
          date,
        });
      case "trend":
        return jsonOk({
          data: await getFarmMilkTrend(Number(url.searchParams.get("days") ?? 7)),
        });
      case "open":
        return jsonOk({ data: await listOpenMilkSessions() });
      case "session":
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({
          session: await getMilkSession(id),
          board: await listSessionCowBoard(id),
        });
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
      case "open": {
        const user = await requirePermission("milk.create");
        const parsed = z
          .object({
            shift: z.enum(MILK_SHIFTS).optional(),
            farmDate: z.string().optional(),
            notes: z.string().optional(),
          })
          .parse(body);
        const session = await openMilkSession({ userId: user.id, ...parsed });
        return jsonOk({ ok: true, session });
      }
      case "complete": {
        await requirePermission("milk.create");
        await completeMilkSession(String(body.sessionId));
        return jsonOk({ ok: true });
      }
      case "reopen": {
        const user = await requirePermission("milk.correct");
        await reopenMilkSession(String(body.sessionId), user.id);
        return jsonOk({ ok: true });
      }
      case "saveEntry": {
        const user = await requirePermission("milk.create");
        const parsed = z
          .object({
            sessionId: z.string(),
            cowId: z.string(),
            litres: z.coerce.number(),
            notes: z.string().optional(),
          })
          .parse(body);
        const entry = await upsertMilkEntry({ ...parsed, userId: user.id });
        return jsonOk({ ok: true, entry });
      }
      default:
        return jsonError(new Error(`Unknown action: ${action}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
