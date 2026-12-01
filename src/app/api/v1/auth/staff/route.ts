import { jsonError, jsonOk } from "@/server/api/http";
import { listEmployeeCards } from "@/server/auth/login";

/** Public only while EMPLOYEE_LOGIN_REQUIRED is off. Names and codes, never PINs. */
export async function GET() {
  try {
    return jsonOk({ data: await listEmployeeCards() });
  } catch (error) {
    return jsonError(error);
  }
}
