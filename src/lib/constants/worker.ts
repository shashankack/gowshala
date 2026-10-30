export const PROBLEM_TYPES = [
  "water",
  "fodder",
  "health",
  "clean",
  "equipment",
  "electricity",
  "material",
  "other",
] as const;

export type ProblemType = (typeof PROBLEM_TYPES)[number];

export const MEDICAL_KINDS = [
  "checkup",
  "treatment",
  "issue",
  "vaccination",
  "report",
  "emergency",
] as const;

export type MedicalKind = (typeof MEDICAL_KINDS)[number];

export const HERD_KINDS = ["milking", "dry", "calf", "bull"] as const;
export type HerdKind = (typeof HERD_KINDS)[number];

export const SCHEDULE_BUCKETS = ["daily", "weekly", "monthly", "event"] as const;
export type ScheduleBucket = (typeof SCHEDULE_BUCKETS)[number];

export function isProblemType(value: string): value is ProblemType {
  return (PROBLEM_TYPES as readonly string[]).includes(value);
}

export function isMedicalKind(value: string): value is MedicalKind {
  return (MEDICAL_KINDS as readonly string[]).includes(value);
}

export function herdKind(cow: {
  gender: string;
  lactationStatus: string | null;
  approximateAgeYears: number | null;
}): HerdKind {
  const lactation = (cow.lactationStatus ?? "").toUpperCase();
  if (lactation.includes("CALF") || (cow.approximateAgeYears != null && cow.approximateAgeYears < 1)) {
    return "calf";
  }
  if (cow.gender === "MALE") return "bull";
  if (lactation.includes("DRY")) return "dry";
  return "milking";
}

export function scheduleBucket(scheduleType: string, intervalDays: number | null): ScheduleBucket {
  if (scheduleType === "ONE_TIME") return "event";
  if (scheduleType === "WEEKDAYS") return "weekly";
  if (scheduleType === "EVERY_N_DAYS") {
    if ((intervalDays ?? 0) >= 28) return "monthly";
    if ((intervalDays ?? 0) >= 7) return "weekly";
  }
  return "daily";
}

export function parseScannedTag(raw: string) {
  const text = raw.trim();
  if (!text) return "";
  try {
    const url = new URL(text);
    const fromQuery = url.searchParams.get("tag");
    if (fromQuery) return fromQuery.trim();
    const last = url.pathname.split("/").filter(Boolean).pop();
    if (last) return decodeURIComponent(last).trim();
  } catch {
    /* plain tag */
  }
  return text.replace(/^tag:/i, "").trim();
}
