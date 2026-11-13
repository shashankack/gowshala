export type Person = {
  profileId: string;
  employeeCode: string;
  displayName: string;
  team: string | null;
  phone: string | null;
  employmentStatus: string | null;
  role: "EMPLOYEE" | "SUPERVISOR" | "ADMIN" | null;
};
