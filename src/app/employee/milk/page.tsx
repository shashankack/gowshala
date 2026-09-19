import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MilkStartSessionButton } from "@/features/milk/start-session-button";
import { logoutAction } from "@/features/auth/actions";
import { farmDateKey, toFarmParts } from "@/lib/formatting/farm-time";
import { suggestMilkShift } from "@/lib/constants/milk";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { getFarmMilkDaySummary, listOpenMilkSessions } from "@/server/milk/service";

function shiftLabel(t: (key: string) => string, shift: string) {
  const key = `milk.shift.${shift}`;
  const label = t(key);
  return label === key ? shift : label;
}

export default async function EmployeeMilkPage() {
  let user;
  try {
    user = await requirePermission("milk.create");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const farmDate = farmDateKey();
  const [openSessions, summary] = await Promise.all([
    listOpenMilkSessions(),
    getFarmMilkDaySummary(farmDate),
  ]);
  const defaultShift = suggestMilkShift(toFarmParts().hour);

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow={t("employee.milk.eyebrow")}
        title={t("employee.milk.title")}
        description={t("employee.milk.description", {
          displayName: user.displayName,
          farmDate,
        })}
        actions={
          <div className="flex items-center gap-2">
            <LocaleSwitcher size="sm" />
            <ThemeToggle size="sm" className="border border-border/70" />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                {t("common.logOut")}
              </Button>
            </form>
          </div>
        }
      />

      <Panel className="flex flex-wrap items-center justify-between gap-3 animate-rise-delay-1">
        <div>
          <p className="text-sm text-muted-foreground">{t("employee.milk.todayTotal")}</p>
          <p className="font-display text-2xl font-semibold tabular-nums text-primary">
            {summary.dailyTotal.toFixed(1)} L
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/employee/today">{t("employee.milk.backToTasks")}</Link>
          </Button>
          <MilkStartSessionButton defaultShift={defaultShift} returnTo="/employee/milk" />
        </div>
      </Panel>

      <Panel className="!p-0 overflow-hidden animate-rise-delay-1">
        <div className="border-b border-border/60 px-4 py-3">
          <h2 className="font-display text-lg font-semibold">
            {t("employee.milk.openSessionsHeading", { count: openSessions.length })}
          </h2>
        </div>
        {openSessions.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyState
              title={t("employee.milk.emptyOpenTitle")}
              hint={t("employee.milk.emptyOpenHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {openSessions.map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <p className="font-medium">{shiftLabel(t, session.shift)}</p>
                  <p className="text-sm text-muted-foreground">{session.farmDate}</p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/employee/milk/${session.id}`}>{t("employee.milk.enterMilk")}</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
