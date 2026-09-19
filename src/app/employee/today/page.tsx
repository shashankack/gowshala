import { redirect } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  EmployeeTodayTasks,
  type EmployeeTodayTask,
} from "@/features/proof/employee-today-tasks";
import { logoutAction } from "@/features/auth/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
import { getConfirmedProofForTask } from "@/server/proof/service";
import { listOpenMilkSessions } from "@/server/milk/service";
import { requirePermission, userHasPermission } from "@/server/permissions/check";
import { bucketTasks, listTasksForUser } from "@/server/tasks/service";

function formatWindow(startIso: string, endIso: string) {
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  };
  return `${new Date(startIso).toLocaleTimeString("en-IN", opts)}–${new Date(endIso).toLocaleTimeString("en-IN", opts)} IST`;
}

async function withProofIds(
  tasks: Awaited<ReturnType<typeof listTasksForUser>>,
  userId: string,
): Promise<EmployeeTodayTask[]> {
  return Promise.all(
    tasks.map(async (task) => {
      const confirmed =
        task.proofType === "VIDEO" ? await getConfirmedProofForTask(task.id, userId) : null;
      return {
        id: task.id,
        name: task.name,
        instructions: task.instructions,
        categoryName: task.categoryName,
        status: task.status,
        dueStartAt: task.dueStartAt,
        dueEndAt: task.dueEndAt,
        proofType: task.proofType,
        proofMinSeconds: task.proofMinSeconds,
        proofMaxSeconds: task.proofMaxSeconds,
        confirmedProofId: confirmed?.id ?? null,
        timeWindow: formatWindow(task.dueStartAt, task.dueEndAt),
      };
    }),
  );
}

export default async function EmployeeTodayPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const params = searchParams ? await searchParams : {};
  const farmDate = farmDateKey();
  const tasks = await listTasksForUser(user.id, farmDate);
  const raw = bucketTasks(tasks);
  const buckets = {
    overdue: await withProofIds(raw.overdue, user.id),
    dueNow: await withProofIds(raw.dueNow, user.id),
    upcoming: await withProofIds(raw.upcoming, user.id),
    completed: await withProofIds(raw.completed, user.id),
  };
  const errorKey = params.error?.startsWith("errors.") ? params.error : null;
  const canEnterMilk = await userHasPermission(user.id, "milk.create");
  const canSubmitFinance =
    (await userHasPermission(user.id, "expense.create")) ||
    (await userHasPermission(user.id, "request.create"));
  const openMilk = canEnterMilk ? await listOpenMilkSessions() : [];

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow={t("employee.today.eyebrow")}
        title={t("employee.today.title")}
        description={t("employee.today.description", {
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

      {canEnterMilk ? (
        <Panel className="flex flex-wrap items-center justify-between gap-3 animate-rise">
          <div>
            <p className="font-display text-lg font-semibold">{t("employee.milk.todayLinkTitle")}</p>
            <p className="text-sm text-muted-foreground">
              {openMilk.length > 0
                ? t("employee.milk.todayLinkOpen", { count: openMilk.length })
                : t("employee.milk.todayLinkHint")}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/employee/milk">{t("employee.milk.todayLinkButton")}</Link>
          </Button>
        </Panel>
      ) : null}

      {canSubmitFinance ? (
        <Panel className="flex flex-wrap items-center justify-between gap-3 animate-rise">
          <div>
            <p className="font-display text-lg font-semibold">
              {t("employee.finance.todayLinkTitle")}
            </p>
            <p className="text-sm text-muted-foreground">{t("employee.finance.todayLinkHint")}</p>
          </div>
          <Button asChild size="sm">
            <Link href="/employee/finance">{t("employee.finance.todayLinkButton")}</Link>
          </Button>
        </Panel>
      ) : null}

      {errorKey ? (
        <Panel className="animate-rise">
          <p className="text-sm text-destructive">{t(errorKey)}</p>
        </Panel>
      ) : null}

      <div className="animate-rise-delay-1">
        <EmployeeTodayTasks buckets={buckets} />
      </div>
    </PageShell>
  );
}
