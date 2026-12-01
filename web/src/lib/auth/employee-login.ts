/** True unless EMPLOYEE_LOGIN_REQUIRED is explicitly turned off. */
export function employeeLoginRequired() {
  const raw = (process.env.EMPLOYEE_LOGIN_REQUIRED ?? "true").trim().toLowerCase();
  return raw !== "false" && raw !== "0" && raw !== "no" && raw !== "off";
}

export type EmployeeCard = {
  userId: string;
  displayName: string;
  employeeCode: string;
  team: string | null;
  role: "EMPLOYEE" | "SUPERVISOR";
};
