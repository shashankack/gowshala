import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { completeTaskAction, startTaskAction } from "@/features/tasks/actions";
import { logoutAction } from "@/features/auth/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
import type { Translator } from "@/i18n/get-dictionary";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { getTranslator } from "@/i18n/server";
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

function statusLabel(t: Translator, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

function TaskCard({
  task,
  t,
}: {
  task: {
    id: string;
    name: string;
    instructions: string | null;
    categoryName: string;
    status: string;
    dueStartAt: string;
    dueEndAt: string;
    proofType: string;
  };
  t: Translator;
}) {
  return (
    <li className="rounded-xl border border-border/60 bg-secondary/30 p-4 space-y-3">
      <div>
        <p className="font-display text-lg font-semibold">{task.name}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("employee.today.taskMeta", {
            categoryName: task.categoryName,
            timeWindow: formatWindow(task.dueStartAt, task.dueEndAt),
            status: statusLabel(t, task.status),
          })}
        </p>
        {task.instructions ? (
          <p className="mt-2 text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
        ) : null}
        {task.proofType === "VIDEO" ? (
          <p className="mt-2 text-xs text-primary/80">{t("employee.today.videoProofNotice")}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {["SCHEDULED", "ASSIGNED", "OVERDUE"].includes(task.status) ? (
          <form action={startTaskAction}>
            <input type="hidden" name="taskId" value={task.id} />
            <Button type="submit" size="sm">
              {t("common.start")}
            </Button>
          </form>
        ) : null}
        {["IN_PROGRESS", "ASSIGNED", "OVERDUE"].includes(task.status) ? (
          <form action={completeTaskAction}>
            <input type="hidden" name="taskId" value={task.id} />
            <Button type="submit" size="sm" variant="secondary">
              {t("common.complete")}
            </Button>
          </form>
        ) : null}
      </div>
    </li>
  );
}

function Section({
  title,
  sectionKey,
  hintKey,
  tasks,
  t,
}: {
  title: string;
  sectionKey: string;
  hintKey: string;
  tasks: Parameters<typeof TaskCard>[0]["task"][];
  t: Translator;
}) {
  return (
    <Panel className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
        {t("employee.today.sectionHeading", { title, count: tasks.length })}
      </h2>
      {tasks.length === 0 ? (
        <EmptyState title={t("employee.today.emptySectionTitle", { section: sectionKey })} hint={t(hintKey)} />
      ) : (
        <ul className="space-y-3">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} t={t} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default async function EmployeeTodayPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const farmDate = farmDateKey();
  const tasks = await listTasksForUser(user.id, farmDate);
  const buckets = bucketTasks(tasks);

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow={t("employee.today.eyebrow")}
        title={t("employee.today.title")}
        description={t("employee.today.description", { displayName: user.displayName, farmDate })}
        actions={
          <div className="flex items-center gap-2">
            <LocaleSwitcher size="sm" className="border border-border/70 rounded-full" />
            <ThemeToggle size="sm" className="border border-border/70" />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                {t("common.logOut")}
              </Button>
            </form>
          </div>
        }
      />

      <div className="space-y-4 animate-rise-delay-1">
        <Section
          title={t("employee.today.sectionOverdue")}
          sectionKey={t("employee.today.sectionOverdue").toLowerCase()}
          hintKey="employee.today.hintOverdue"
          tasks={buckets.overdue}
          t={t}
        />
        <Section
          title={t("employee.today.sectionDueNow")}
          sectionKey={t("employee.today.sectionDueNow").toLowerCase()}
          hintKey="employee.today.hintDueNow"
          tasks={buckets.dueNow}
          t={t}
        />
        <Section
          title={t("employee.today.sectionUpcoming")}
          sectionKey={t("employee.today.sectionUpcoming").toLowerCase()}
          hintKey="employee.today.hintUpcoming"
          tasks={buckets.upcoming}
          t={t}
        />
        <Section
          title={t("employee.today.sectionCompleted")}
          sectionKey={t("employee.today.sectionCompleted").toLowerCase()}
          hintKey="employee.today.hintCompleted"
          tasks={buckets.completed}
          t={t}
        />
      </div>
    </PageShell>
  );
}
