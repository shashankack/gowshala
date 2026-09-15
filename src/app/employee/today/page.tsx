import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { completeTaskAction, startTaskAction } from "@/features/tasks/actions";
import { logoutAction } from "@/features/auth/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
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

function TaskCard({
  task,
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
}) {
  return (
    <li className="rounded-xl border border-border/60 bg-secondary/30 p-4 space-y-3">
      <div>
        <p className="font-display text-lg font-semibold">{task.name}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {task.categoryName} · {formatWindow(task.dueStartAt, task.dueEndAt)} · {task.status}
        </p>
        {task.instructions ? (
          <p className="mt-2 text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
        ) : null}
        {task.proofType === "VIDEO" ? (
          <p className="mt-2 text-xs text-primary/80">Live video proof required (upload in next phase).</p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {["SCHEDULED", "ASSIGNED", "OVERDUE"].includes(task.status) ? (
          <form action={startTaskAction}>
            <input type="hidden" name="taskId" value={task.id} />
            <Button type="submit" size="sm">
              Start
            </Button>
          </form>
        ) : null}
        {["IN_PROGRESS", "ASSIGNED", "OVERDUE"].includes(task.status) ? (
          <form action={completeTaskAction}>
            <input type="hidden" name="taskId" value={task.id} />
            <Button type="submit" size="sm" variant="secondary">
              Complete
            </Button>
          </form>
        ) : null}
      </div>
    </li>
  );
}

const SECTION_HINTS: Record<string, string> = {
  Overdue: "You’re clear — nothing overdue.",
  "Due now": "No tasks in the current window. Check Upcoming.",
  Upcoming: "Nothing later today. Take a breather.",
  Completed: "Finish a task and it will show up here.",
};

function Section({
  title,
  tasks,
}: {
  title: string;
  tasks: Parameters<typeof TaskCard>[0]["task"][];
}) {
  return (
    <Panel className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
        {title} ({tasks.length})
      </h2>
      {tasks.length === 0 ? (
        <EmptyState title={`No ${title.toLowerCase()} tasks`} hint={SECTION_HINTS[title]} />
      ) : (
        <ul className="space-y-3">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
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

  const tasks = await listTasksForUser(user.id, farmDateKey());
  const buckets = bucketTasks(tasks);

  return (
    <PageShell width="narrow">
      <PageHeader
        eyebrow="Employee"
        title="Today"
        description={`${user.displayName} · ${farmDateKey()}`}
        actions={
          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" className="border border-border/70" />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Log out
              </Button>
            </form>
          </div>
        }
      />

      <div className="space-y-4 animate-rise-delay-1">
        <Section title="Overdue" tasks={buckets.overdue} />
        <Section title="Due now" tasks={buckets.dueNow} />
        <Section title="Upcoming" tasks={buckets.upcoming} />
        <Section title="Completed" tasks={buckets.completed} />
      </div>
    </PageShell>
  );
}
