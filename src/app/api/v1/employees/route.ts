import { z } from "zod";

import { jsonError, jsonOk, readJson } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import {
  createEmployee,
  deactivateEmployee,
  listAssignableRoles,
  listEmployees,
  updateEmployee,
} from "@/server/employees/service";

export async function GET(request: Request) {
  try {
    await requirePermission("employee.read");
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "list";
    if (view === "roles") {
      return jsonOk({ data: await listAssignableRoles() });
    }
    return jsonOk({ data: await listEmployees() });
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
        const user = await requirePermission("employee.create");
        const parsed = z
          .object({
            employeeCode: z.string(),
            displayName: z.string(),
            phone: z.string().optional(),
            email: z.string().optional(),
            team: z.string().optional(),
            pin: z.string().optional(),
            role: z.enum(["EMPLOYEE", "SUPERVISOR"]).optional(),
          })
          .parse(body);
        const result = await createEmployee({ ...parsed, actorId: user.id });
        return jsonOk({ ok: true, ...result });
      }
      case "deactivate": {
        const user = await requirePermission("employee.deactivate");
        await deactivateEmployee(String(body.profileId), user.id);
        return jsonOk({ ok: true });
      }
      case "update": {
        const user = await requirePermission("employee.update");
        const parsed = z
          .object({
            profileId: z.string().min(1),
            employeeCode: z.string().min(1),
            displayName: z.string().min(1),
            phone: z.string().min(1),
            team: z.string().optional(),
            pin: z.string().regex(/^\d{4,6}$/).optional(),
            role: z.enum(["EMPLOYEE", "SUPERVISOR"]),
            employmentStatus: z.enum(["ACTIVE", "INACTIVE"]),
          })
          .parse(body);
        await updateEmployee(parsed.profileId, { ...parsed, actorId: user.id });
        return jsonOk({ ok: true });
      }
      case "resetPin": {
        await requirePermission("employee.update");
        const parsed = z
          .object({ profileId: z.string(), pin: z.string().regex(/^\d{4,6}$/) })
          .parse(body);
        await updateEmployee(parsed.profileId, { pin: parsed.pin });
        return jsonOk({ ok: true });
      }
      default:
        return jsonError(new Error(`Unknown action: ${action}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
