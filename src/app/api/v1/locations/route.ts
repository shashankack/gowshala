import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { createLocation, listLocations, updateLocation } from "@/server/locations/service";

export async function GET() {
  try {
    await requirePermission("settings.manage");
    return jsonOk({ data: await listLocations() });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requirePermission("settings.manage");
    const body = (await readJson(request)) as { action?: string } & Record<string, unknown>;
    const action = body.action;
    if (!action) return jsonError(new Error("Missing action"));

    if (action === "create") {
      const parsed = z
        .object({
          name: z.string(),
          code: z.string().optional(),
          description: z.string().optional(),
        })
        .parse(body);
      const id = await createLocation(parsed);
      return jsonOk({ ok: true, id });
    }

    if (action === "toggle") {
      const parsed = z
        .object({ id: z.string(), isActive: z.boolean() })
        .parse(body);
      await updateLocation(parsed.id, { isActive: parsed.isActive });
      return jsonOk({ ok: true });
    }

    return jsonError(new Error(`Unknown action: ${action}`));
  } catch (error) {
    return jsonError(error);
  }
}
