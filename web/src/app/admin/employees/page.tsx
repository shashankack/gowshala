import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { deactivateEmployeeAction } from "@/features/employees/actions";
import { CreateEmployeeForm } from "@/features/employees/forms";
import { getTranslator } from "@/i18n/server";
import type { Translator } from "@/i18n/get-dictionary";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

export const dynamic = "force-dynamic";

type EmployeeRow = {
  profileId: string;
  employeeCode: string;
  displayName: string;
  team: string | null;
  phone: string | null;
  employmentStatus: string | null;
};

function statusLabel(t: Translator, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

export default async function EmployeesPage() {
  await requirePermissionMe("employee.read");

  const t = await getTranslator();
  const employees = await apiData<EmployeeRow[]>("/api/v1/employees");

  return (
    <PageShell>
      <PageHeader
        eyebrow={t("admin.employees.eyebrow")}
        title={t("admin.employees.title")}
        description={t("admin.employees.description")}
      />

      <Panel className="animate-rise-delay-1">
        <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.employees.addEmployeeHeading")}</h2>
        <CreateEmployeeForm />
      </Panel>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.employees.listHeading", { count: employees.length })}
          </h2>
        </div>
        {employees.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState title={t("admin.employees.emptyTitle")} hint={t("admin.employees.emptyHint")} />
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
                    {[emp.team, emp.phone, emp.employmentStatus ? statusLabel(t, emp.employmentStatus) : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {emp.employmentStatus === "ACTIVE" ? (
                  <form action={deactivateEmployeeAction}>
                    <input type="hidden" name="profileId" value={emp.profileId} />
                    <Button type="submit" size="sm" variant="outline">
                      {t("common.deactivate")}
                    </Button>
                  </form>
                ) : (
                  <span className="text-sm text-muted-foreground">{t("common.inactive")}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
