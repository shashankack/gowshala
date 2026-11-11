import { z } from "zod";

import { farmDateKey } from "@/lib/formatting/farm-time";
import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requireOwner, requirePermission } from "@/server/permissions/check";
import {
  completeTask,
  createCategory,
  createTemplate,
  deleteCategory,
  deleteTaskInstance,
  deleteTemplate,
  generateTasks,
  getTemplateDetail,
  listAssignableEmployees,
  listCategories,
  listFarmOpsBoard,
  listInstancesForFarmDate,
  listTemplatesForEditor,
  setTemplateActive,
  startTask,
  updateCategory,
  updateTemplate,
  verifyTask,
} from "@/server/tasks/service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "board";
    const id = url.searchParams.get("id");
    const date = url.searchParams.get("date") ?? farmDateKey();

    switch (view) {
      case "board":
        await requireOwner();
        return jsonOk({ data: await listFarmOpsBoard(date), date });
      case "instances":
        await requireOwner();
        return jsonOk({ data: await listInstancesForFarmDate(date), date });
      case "categories":
        await requirePermission("task_category.read");
        return jsonOk({ data: await listCategories() });
      case "templates":
        await requirePermission("task_template.read");
        return jsonOk({ data: await listTemplatesForEditor() });
      case "template":
        await requirePermission("task_template.read");
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({ data: await getTemplateDetail(id) });
      case "assignable":
        await requireOwner();
        return jsonOk({ data: await listAssignableEmployees() });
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
    if (!action || typeof action !== "string") return jsonError(new Error("Missing action"));

    switch (action) {
      case "createCategory": {
        await requirePermission("task_category.manage");
        const parsed = z
          .object({ name: z.string(), code: z.string() })
          .parse(body);
        const id = await createCategory(parsed);
        return jsonOk({ ok: true, id });
      }
      case "updateCategory": {
        await requirePermission("task_category.manage");
        const parsed = z
          .object({ id: z.string(), name: z.string(), code: z.string() })
          .parse(body);
        await updateCategory(parsed);
        return jsonOk({ ok: true });
      }
      case "deleteCategory": {
        await requirePermission("task_category.manage");
        await deleteCategory(String(body.id));
        return jsonOk({ ok: true });
      }
      case "createTemplate": {
        await requirePermission("task_template.create");
        const id = await createTemplate(body as Parameters<typeof createTemplate>[0]);
        return jsonOk({ ok: true, id });
      }
      case "updateTemplate": {
        await requirePermission("task_template.update");
        const id = String(body.id);
        await updateTemplate(id, body as Parameters<typeof updateTemplate>[1]);
        return jsonOk({ ok: true });
      }
      case "setTemplateActive": {
        await requirePermission("task_template.update");
        await setTemplateActive(String(body.id), Boolean(body.isActive));
        return jsonOk({ ok: true });
      }
      case "deleteTemplate": {
        await requirePermission("task_template.update");
        await deleteTemplate(String(body.id));
        return jsonOk({ ok: true });
      }
      case "deleteInstance": {
        await requirePermission("task_template.update");
        await deleteTaskInstance(String(body.id));
        return jsonOk({ ok: true });
      }
      case "generate": {
        await requirePermission("task_template.create");
        const result = await generateTasks({
          daysAhead: typeof body.daysAhead === "number" ? body.daysAhead : undefined,
          templateId: typeof body.templateId === "string" ? body.templateId : undefined,
        });
        return jsonOk({ ok: true, ...result });
      }
      case "start": {
        const user = await requirePermission("task.start");
        await startTask(String(body.taskId), user.id);
        return jsonOk({ ok: true });
      }
      case "complete": {
        const user = await requirePermission("task.complete");
        await completeTask(String(body.taskId), user.id);
        return jsonOk({ ok: true });
      }
      case "verify": {
        const user = await requirePermission("task.verify");
        await verifyTask(String(body.taskId), user.id);
        return jsonOk({ ok: true });
      }
      default:
        return jsonError(new Error(`Unknown action: ${action}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
