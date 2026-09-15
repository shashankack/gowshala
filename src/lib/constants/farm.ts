export const DEFAULT_FARM_ID = "farm_gowshala_01";

export const COW_STATUSES = ["ACTIVE", "SOLD", "DECEASED", "ARCHIVED"] as const;
export type CowStatus = (typeof COW_STATUSES)[number];

export const COW_GENDERS = ["FEMALE", "MALE"] as const;
export type CowGender = (typeof COW_GENDERS)[number];

export const LACTATION_STATUSES = ["LACTATING", "DRY", "HEIFER", "UNKNOWN"] as const;
export type LactationStatus = (typeof LACTATION_STATUSES)[number];

export const PREGNANCY_STATUSES = ["OPEN", "PREGNANT", "UNKNOWN"] as const;
export type PregnancyStatus = (typeof PREGNANCY_STATUSES)[number];

export const EMPLOYMENT_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];
