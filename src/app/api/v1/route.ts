import { jsonOk } from "@/server/api/http";

/** Discovery index for the Worker JSON API. */
export async function GET() {
  return jsonOk({
    name: "gowshala-api",
    version: "v1",
    endpoints: [
      "/api/v1/health",
      "/api/v1/auth/login",
      "/api/v1/auth/logout",
      "/api/v1/auth/me",
      "/api/v1/owner",
      "/api/v1/worker",
      "/api/v1/tasks",
      "/api/v1/cows",
      "/api/v1/employees",
      "/api/v1/milk",
      "/api/v1/finance",
      "/api/v1/locations",
      "/api/v1/reports",
      "/api/v1/audit",
      "/api/v1/proofs/*",
      "/api/v1/media",
    ],
  });
}
