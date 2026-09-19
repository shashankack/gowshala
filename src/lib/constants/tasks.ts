export const TASK_STATUSES = [
  "SCHEDULED",
  "ASSIGNED",
  "IN_PROGRESS",
  "SUBMITTED",
  "COMPLETED",
  "VERIFIED",
  "OVERDUE",
  "REJECTED",
  "SKIPPED",
  "CANCELLED",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const SCHEDULE_TYPES = [
  "ONE_TIME",
  "DAILY",
  "EVERY_N_DAYS",
  "WEEKDAYS",
] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];

export const TASK_SCOPES = ["FARM", "LOCATION", "COW", "COW_GROUP", "GENERAL"] as const;
export type TaskScope = (typeof TASK_SCOPES)[number];

export const PROOF_TYPES = ["NONE", "VIDEO"] as const;
export type ProofType = (typeof PROOF_TYPES)[number];

export const PROOF_STATUSES = ["PENDING", "UPLOADED", "CONFIRMED", "REJECTED"] as const;
export type ProofStatus = (typeof PROOF_STATUSES)[number];

export const ASSIGNEE_TYPES = ["USER", "ROLE"] as const;
export type AssigneeType = (typeof ASSIGNEE_TYPES)[number];

export const DEFAULT_CATEGORIES = [
  { code: "MILKING", name: "Milking" },
  { code: "FEEDING", name: "Feeding" },
  { code: "COW_CARE", name: "Cow Care" },
  { code: "GOBAR", name: "Gobar / Waste" },
  { code: "SHED", name: "Shed Cleaning" },
  { code: "WATERING", name: "Watering" },
  { code: "FODDER", name: "Fodder / Grass" },
  { code: "FIELD", name: "Crop / Field Work" },
  { code: "DAIRY", name: "Dairy Processing" },
  { code: "GHEE", name: "Ghee Production" },
  { code: "MAINTENANCE", name: "Maintenance" },
  { code: "VET", name: "Veterinary" },
  { code: "GENERAL", name: "General Farm Work" },
] as const;
