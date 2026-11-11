import { jsonError, jsonOk } from "@/server/api/http";
import { requirePermission } from "@/server/permissions/check";
import {
  getFinanceReport,
  getMilkReport,
  getOpsCompletionTrend,
  getOpsDayReport,
  getReportsDashboard,
} from "@/server/reports/service";

export async function GET(request: Request) {
  try {
    await requirePermission("report.read");
    const url = new URL(request.url);
    const view = url.searchParams.get("view") ?? "dashboard";

    switch (view) {
      case "dashboard":
        return jsonOk({ data: await getReportsDashboard() });
      case "ops":
        return jsonOk({ data: await getOpsDayReport() });
      case "milk":
        return jsonOk({ data: await getMilkReport() });
      case "finance":
        return jsonOk({ data: await getFinanceReport() });
      case "opsTrend":
        return jsonOk({
          data: await getOpsCompletionTrend(Number(url.searchParams.get("days") ?? 14)),
        });
      default:
        return jsonError(new Error(`Unknown view: ${view}`));
    }
  } catch (error) {
    return jsonError(error);
  }
}
