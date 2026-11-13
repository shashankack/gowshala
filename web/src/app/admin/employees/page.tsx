import { PageShell } from "@/components/layout/page-shell";
import { PeopleBoard } from "@/features/employees/people-board";
import type { Person } from "@/features/employees/types";
import { afterGate, hasPermission, requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const session = requirePermissionMe("employee.read");
  const peoplePromise = afterGate(session, apiData<Person[]>("/api/v1/employees"));
  const me = await session;
  const people = await peoplePromise;

  return (
    <PageShell width="wide">
      <PeopleBoard
        people={people}
        canCreate={hasPermission(me, "employee.create")}
        canUpdate={hasPermission(me, "employee.update")}
      />
    </PageShell>
  );
}
