import { generateTasks } from "@/server/tasks/service";
import { getAuthContext } from "@/server/permissions/check";

export async function POST() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.permissions.includes("task_template.create")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await generateTasks({ daysAhead: 7 });
  return Response.json({ ok: true, ...result });
}
