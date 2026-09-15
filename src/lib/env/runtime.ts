import { env } from "cloudflare:workers";

export function getFarmTimezone() {
  return env.FARM_TIMEZONE ?? "Asia/Kolkata";
}
