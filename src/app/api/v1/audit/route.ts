import { jsonError, jsonOk } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import { listAuditLogs } from "@/server/audit/service";

export async function GET(request: Request) {
  try {
    await requirePermission("audit.read");
    const url = new URL(request.url);
    const data = await listAuditLogs({
      limit: Number(url.searchParams.get("limit") ?? 50),
      event: url.searchParams.get("event") ?? undefined,
      fromIso: url.searchParams.get("from") ?? undefined,
      toIso: url.searchParams.get("to") ?? undefined,
    });
    return jsonOk({ data });
  } catch (error) {
    return jsonError(error);
  }
}
