import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import {
  addCowToGroup,
  changeCowTag,
  createCow,
  createCowGroup,
  getCow,
  listCowGroups,
  listCows,
  listTagHistory,
  updateCow,
} from "@/server/cows/service";

export async function GET(request: Request) {
  try {
    await requirePermission("cow.read");
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "list";
    const id = url.searchParams.get("id");

    switch (view) {
      case "list":
        return jsonOk({ data: await listCows() });
      case "groups":
        return jsonOk({ data: await listCowGroups() });
      case "detail":
        if (!id) return jsonError(new Error("Missing id"));
        return jsonOk({
          cow: await getCow(id),
          tagHistory: await listTagHistory(id),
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
      case "create": {
        const user = await requirePermission("cow.create");
        const id = await createCow({
          ...(body as Parameters<typeof createCow>[0]),
          actorId: user.id,
        });
        return jsonOk({ ok: true, id });
      }
      case "archive": {
        await requirePermission("cow.update");
        await updateCow(String(body.id), { status: "ARCHIVED" });
        return jsonOk({ ok: true });
      }
      case "changeTag": {
        const user = await requirePermission("cow.update");
        const parsed = z
          .object({ cowId: z.string(), newTagNumber: z.string(), notes: z.string().optional() })
          .parse(body);
        await changeCowTag(parsed.cowId, parsed.newTagNumber, parsed.notes, user.id);
        return jsonOk({ ok: true });
      }
      case "createGroup": {
        await requirePermission("cow.create");
        const parsed = z
          .object({ name: z.string(), code: z.string().optional(), description: z.string().optional() })
          .parse(body);
        const id = await createCowGroup(parsed);
        return jsonOk({ ok: true, id });
      }
      case "assignGroup": {
        await requirePermission("cow.update");
        await addCowToGroup(String(body.groupId), String(body.cowId));
        return jsonOk({ ok: true });
      }
      default:
        return jsonError(new Error(`Unknown action: ${action}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
