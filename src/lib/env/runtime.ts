import { env } from "cloudflare:workers";

export function getFarmTimezone() {
  return env.FARM_TIMEZONE ?? "Asia/Kolkata";
}

/** Local/dev only: allow employee UI on desktop. Never enable in production. */
export function isEmployeeUiDevBypass() {
  const value = env.EMPLOYEE_UI_DEV_BYPASS;
  return value === "true" || value === "1";
}
