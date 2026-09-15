import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { deactivateEmployeeAction } from "@/features/employees/actions";
import { CreateEmployeeForm } from "@/features/employees/forms";
import { requirePermission } from "@/server/permissions/check";
import { listEmployees } from "@/server/employees/service";

export default async function EmployeesPage() {
  try {
    await requirePermission("employee.read");
  } catch {
    redirect("/login");
  }

  const employees = await listEmployees();

  return (
    <PageShell>
      <PageHeader eyebrow="Admin" title="Employees" description="Create staff and control access." />

      <Panel className="animate-rise-delay-1">
        <h2 className="mb-4 font-display text-lg font-semibold">Add employee</h2>
        <CreateEmployeeForm />
      </Panel>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">All employees ({employees.length})</h2>
        </div>
        {employees.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title="No staff yet"
              hint="Add someone above with a code and PIN — they can sign in on the phone app."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {employees.map((emp) => (
              <li
                key={emp.profileId}
                className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6"
              >
                <div>
                  <p className="font-medium">
                    {emp.employeeCode} · {emp.displayName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {[emp.team, emp.phone, emp.employmentStatus].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {emp.employmentStatus === "ACTIVE" ? (
                  <form action={deactivateEmployeeAction}>
                    <input type="hidden" name="profileId" value={emp.profileId} />
                    <Button type="submit" size="sm" variant="outline">
                      Deactivate
                    </Button>
                  </form>
                ) : (
                  <span className="text-sm text-muted-foreground">Inactive</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
