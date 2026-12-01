import { env } from "cloudflare:workers";

/** True unless EMPLOYEE_LOGIN_REQUIRED is explicitly turned off. */
export function employeeLoginRequired() {
  const raw = String(
    (env as { EMPLOYEE_LOGIN_REQUIRED?: string }).EMPLOYEE_LOGIN_REQUIRED ?? "true",
  )
    .trim()
    .toLowerCase();
  return raw !== "false" && raw !== "0" && raw !== "no" && raw !== "off";
}
