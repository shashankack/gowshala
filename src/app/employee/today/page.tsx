import { redirect } from "next/navigation";

import { BrandMark } from "@/components/layout/brand-header";
import { PageShell, Panel } from "@/components/layout/page-shell";
import {
  EmployeeTodayTasks,
  type EmployeeTodayTask,
} from "@/features/proof/employee-today-tasks";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { getConfirmedProofForTask } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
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
  let tasks: Awaited<ReturnType<typeof listTasksForUser>> = [];
  try {
    tasks = await listTasksForUser(user.id, farmDate);
  } catch {
    tasks = [];
  }
  const raw = bucketTasks(tasks);
  const buckets = {
    overdue: await withProofIds(raw.overdue, user.id),
    dueNow: await withProofIds(raw.dueNow, user.id),
    upcoming: await withProofIds(raw.upcoming, user.id),
    completed: await withProofIds(raw.completed, user.id),
  };
  const errorKey = params.error?.startsWith("errors.") ? params.error : null;

  const total =
    buckets.overdue.length +
    buckets.dueNow.length +
    buckets.upcoming.length +
    buckets.completed.length;
  const done = buckets.completed.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  const dateLabel = new Date(`${farmDate}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });

  return (
    <PageShell width="narrow">
      <div className="space-y-5 animate-rise">
        <BrandMark />
        <div className="space-y-1">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {dateLabel}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {t("employee.today.greeting", { displayName: user.displayName })}
          </h1>
          <p className="text-sm text-muted-foreground">{t("employee.today.subtitle")}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3 text-sm font-semibold">
            <span>
              {t("employee.today.progressLabel", { done, total })}
            </span>
            <span className="tabular-nums text-muted-foreground">{pct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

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
