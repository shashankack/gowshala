import { z } from "zod";

import { farmDateKey } from "@/lib/formatting/farm-time";
import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requireAnyPermission, requirePermission, userHasPermission } from "@/server/permissions/check";
import { completeTask, startTask } from "@/server/tasks/service";
import {
  addMedicalRecord,
  findCowByTag,
  getCowProfile,
  getWorkerTask,
  greetingKey,
  listHerd,
  listProblems,
  listWorkerCatalog,
  listWorkerDay,
  logCowMilk,
  reportProblem,
  resolveMedicalRecord,
  resolveProblem,
  saveTaskNote,
} from "@/server/worker/service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "today";
    const id = url.searchParams.get("id");
    const tag = url.searchParams.get("tag");
    const date = url.searchParams.get("date") ?? farmDateKey();

    switch (view) {
      case "today": {
        const user = await requirePermission("task_instance.read");
        return jsonOk({
          tasks: await listWorkerDay(user.id, date),
          greetingKey: greetingKey(),
          farmDate: date,
          displayName: user.displayName,
        });
      }
      case "catalog": {
        const user = await requirePermission("task_instance.read");
        return jsonOk({ data: await listWorkerCatalog(user.id) });
      }
      case "task": {
        const user = await requirePermission("task_instance.read");
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getWorkerTask(user.id, id) });
      }
      case "herd": {
        await requirePermission("cow.read");
        return jsonOk({ data: await listHerd() });
      }
      case "cow": {
        await requirePermission("cow.read");
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getCowProfile(id) });
      }
      case "cowByTag": {
        await requirePermission("cow.read");
        if (!tag) return jsonError(new Error("Missing tag"));
        return jsonOk({ data: await findCowByTag(tag) });
      }
      case "problems": {
        await requireAnyPermission(["task_instance.read", "task.verify"]);
        return jsonOk({ data: await listProblems() });
      }
      default:
        return jsonError(new Error(`Unknown view: ${view}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("startTask"), taskId: z.string() }),
  z.object({ action: z.literal("completeTask"), taskId: z.string() }),
  z.object({ action: z.literal("saveNote"), taskId: z.string(), body: z.string() }),
  z.object({
    action: z.literal("logMilk"),
    cowId: z.string(),
    litres: z.coerce.number(),
    notes: z.string().optional(),
  }),
  z.object({
    action: z.literal("addMedical"),
    cowId: z.string(),
    kind: z.string(),
    note: z.string(),
  }),
  z.object({ action: z.literal("resolveMedical"), recordId: z.string() }),
  z.object({
    action: z.literal("reportProblem"),
    type: z.string(),
    locationText: z.string().optional(),
    note: z.string().optional(),
    cowId: z.string().optional(),
  }),
  z.object({ action: z.literal("resolveProblem"), problemId: z.string() }),
]);

export async function POST(request: Request) {
  try {
    const parsed = actionSchema.safeParse(await readJson(request));
    if (!parsed.success) return jsonError(new Error("Invalid payload"));
    const body = parsed.data;

    switch (body.action) {
      case "startTask": {
        const user = await requirePermission("task.start");
        try {
          await startTask(body.taskId, user.id);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (!message.includes("Cannot start")) throw error;
        }
        return jsonOk({ ok: true });
      }
      case "completeTask": {
        const user = await requirePermission("task.complete");
        await completeTask(body.taskId, user.id);
        return jsonOk({ ok: true });
      }
      case "saveNote": {
        const user = await requirePermission("task.complete");
        await saveTaskNote(body.taskId, user.id, body.body);
        return jsonOk({ ok: true });
      }
      case "logMilk": {
        const user = await requirePermission("milk.create");
        const entry = await logCowMilk({
          cowId: body.cowId,
          userId: user.id,
          litres: body.litres,
          notes: body.notes,
        });
        return jsonOk({ ok: true, entry });
      }
      case "addMedical": {
        const user = await requirePermission("cow.update");
        const id = await addMedicalRecord({
          cowId: body.cowId,
          userId: user.id,
          kind: body.kind,
          note: body.note,
        });
        return jsonOk({ ok: true, id });
      }
      case "resolveMedical": {
        const user = await requirePermission("cow.update");
        await resolveMedicalRecord(body.recordId, user.id);
        return jsonOk({ ok: true });
      }
      case "reportProblem": {
        const user = await requirePermission("task.complete");
        const id = await reportProblem({
          userId: user.id,
          type: body.type,
          locationText: body.locationText,
          note: body.note,
          cowId: body.cowId,
        });
        return jsonOk({ ok: true, id });
      }
      case "resolveProblem": {
        const user = await requireAnyPermission(["task.verify", "task.complete"]);
        const allowAny = await userHasPermission(user.id, "task.verify");
        await resolveProblem(body.problemId, user.id, allowAny);
        return jsonOk({ ok: true });
      }
    }
  } catch (error) {
    return jsonError(error);
  }
}
