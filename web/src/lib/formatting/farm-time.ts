/** Asia/Kolkata helpers fixed UTC+05:30, no DST. */

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export function toFarmParts(date = new Date()) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth() + 1,
    day: ist.getUTCDate(),
    hour: ist.getUTCHours(),
    minute: ist.getUTCMinutes(),
    second: ist.getUTCSeconds(),
    weekday: ist.getUTCDay(), // 0=Sun
  };
}

/** A `YYYY-MM-DD` query value, or today when it is missing or not a date. */
export function readFarmDate(value: string | string[] | undefined, today = farmDateKey()) {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
}

export function farmDateKey(date = new Date()) {
  const p = toFarmParts(date);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** Build a UTC Date from farm-local calendar date + HH:mm. */
export function farmLocalToUtc(dateKey: string, hm: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  const asUtcMs = Date.UTC(y!, m! - 1, d!, hh!, mm!, 0) - IST_OFFSET_MS;
  return new Date(asUtcMs);
}

export function addFarmDays(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = Date.UTC(y!, m! - 1, d!) + days * 24 * 60 * 60 * 1000;
  const dt = new Date(utc);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function listFarmDateKeys(fromKey: string, daysAhead: number) {
  const keys: string[] = [];
  for (let i = 0; i <= daysAhead; i++) keys.push(addFarmDays(fromKey, i));
  return keys;
}

export function weekdayOfFarmDate(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
}

export function daysBetweenFarmDates(startKey: string, endKey: string) {
  const [ys, ms, ds] = startKey.split("-").map(Number);
  const [ye, me, de] = endKey.split("-").map(Number);
  const a = Date.UTC(ys!, ms! - 1, ds!);
  const b = Date.UTC(ye!, me! - 1, de!);
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}
