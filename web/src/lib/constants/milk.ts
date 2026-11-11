export const MILK_SHIFTS = ["MORNING", "EVENING", "CUSTOM"] as const;
export type MilkShift = (typeof MILK_SHIFTS)[number];

export const MILK_SESSION_STATUSES = ["OPEN", "COMPLETED"] as const;
export type MilkSessionStatus = (typeof MILK_SESSION_STATUSES)[number];

/** Suggest shift from farm-local hour (IST). */
export function suggestMilkShift(hour: number): Exclude<MilkShift, "CUSTOM"> {
  return hour < 14 ? "MORNING" : "EVENING";
}
