import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { logoutAction } from "@/features/auth/actions";
import {
  SupervisorOpsBoard,
  type SupervisorOpsTask,
} from "@/features/tasks/supervisor-ops-board";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { userHasPermission, requireRole } from "@/server/permissions/check";
import { getFinanceSummary } from "@/server/finance/service";
import { getFarmMilkDaySummary } from "@/server/milk/service";
import { listFarmOpsBoard } from "@/server/tasks/service";
import { getOpsDayReport } from "@/server/reports/service";

function formatWindow(startIso: string, endIso: string) {
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  };
  return `${new Date(startIso).toLocaleTimeString("en-IN", opts)}–${new Date(endIso).toLocaleTimeString("en-IN", opts)} IST`;
}

function assigneeLabel(
  assignees: { displayName: string; employeeCode: string | null }[],
  unassigned: string,
) {
  if (assignees.length === 0) return unassigned;
  return assignees
    .map((a) => (a.employeeCode ? `${a.employeeCode} · ${a.displayName}` : a.displayName))
    .join(", ");
}

export default async function SupervisorPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  let user;
  try {
    user = await requireRole("SUPERVISOR");
  } catch {
    try {
      user = await requireRole("ADMIN");
    } catch {
      redirect("/login");
    }
  }

  const t = await getTranslator();
  const params = searchParams ? await searchParams : {};
  const farmDate = farmDateKey();
  const [board, canVerify, canMilk, canFinance, canReports, milkToday, finance, opsToday] =
    await Promise.all([
      listFarmOpsBoard(farmDate),
      userHasPermission(user.id, "task.verify"),
      userHasPermission(user.id, "milk.read"),
      userHasPermission(user.id, "expense.read").then(
        async (ok) => ok || (await userHasPermission(user.id, "request.read")),
      ),
      userHasPermission(user.id, "report.read"),
      getFarmMilkDaySummary(farmDate),
      getFinanceSummary(),
      getOpsDayReport(farmDate),
    ]);
  const errorKey = params.error?.startsWith("errors.") ? params.error : null;

  const tasks: SupervisorOpsTask[] = board.map((task) => ({
    id: task.id,
    name: task.name,
    instructions: task.instructions,
    categoryName: task.categoryName,
    status: task.status,
    dueStartAt: task.dueStartAt,
    dueEndAt: task.dueEndAt,
    graceUntilAt: task.graceUntilAt,
    proofType: task.proofType,
    timeWindow: formatWindow(task.dueStartAt, task.dueEndAt),
    proofId: task.proofId,
    assigneeLabel: assigneeLabel(task.assignees, t("supervisor.unassigned")),
  }));

  const dateLabel = new Date(`${farmDate}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });

  return (
    <PageShell width="wide">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-rise">
        <div className="space-y-2">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {dateLabel}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("supervisor.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("supervisor.signedInAs", { displayName: user.displayName })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LocaleSwitcher size="sm" />
          <ThemeToggle size="sm" className="border border-border/70" />
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              {t("common.logOut")}
            </Button>
          </form>
        </div>
      </div>

      {errorKey ? (
        <Panel className="animate-rise">
          <p className="text-sm text-destructive">{t(errorKey)}</p>
        </Panel>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3 animate-rise-delay-1">
        {canMilk ? (
          <Panel className="flex flex-col justify-between gap-3">
            <div>
              <p className="font-display text-lg font-semibold">{t("admin.milk.title")}</p>
              <p className="text-sm text-muted-foreground">
                {t("admin.dashboard.actionMilkCount", { litres: milkToday.dailyTotal.toFixed(1) })}
              </p>
            </div>
            <Button asChild size="sm" className="w-fit">
              <Link href="/admin/milk">{t("admin.milk.openSession")}</Link>
            </Button>
          </Panel>
        ) : null}

        {canFinance ? (
          <Panel className="flex flex-col justify-between gap-3">
            <div>
              <p className="font-display text-lg font-semibold">{t("admin.finance.title")}</p>
              <p className="text-sm text-muted-foreground">
                {t("admin.dashboard.actionFinanceCount", {
                  pending: finance.pendingExpenseCount + finance.pendingRequestCount,
                })}
              </p>
            </div>
            <Button asChild size="sm" className="w-fit">
              <Link href="/admin/finance">{t("nav.finance")}</Link>
            </Button>
          </Panel>
        ) : null}

        {canReports ? (
          <Panel className="flex flex-col justify-between gap-3">
            <div>
              <p className="font-display text-lg font-semibold">{t("admin.reports.title")}</p>
              <p className="text-sm text-muted-foreground">
                {t("admin.reports.opsDone")}: {opsToday.done}/{opsToday.total}
              </p>
            </div>
            <Button asChild size="sm" className="w-fit">
              <Link href="/admin/reports">{t("nav.reports")}</Link>
            </Button>
          </Panel>
        ) : null}
      </div>

      <div className="animate-rise-delay-2">
        <SupervisorOpsBoard tasks={tasks} farmDate={farmDate} canVerify={canVerify} />
      </div>
    </PageShell>
  );
}
