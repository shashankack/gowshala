export function getFarmTimezone() {
  return process.env.FARM_TIMEZONE ?? "Asia/Kolkata";
}

/** Desktop workers are allowed; bypass flag kept for compatibility. */
export function isEmployeeUiDevBypass() {
  return true;
}
