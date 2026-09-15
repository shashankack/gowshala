import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { generateTasksAction } from "@/features/tasks/actions";
import { CreateCategoryForm, CreateTemplateForm } from "@/features/tasks/forms";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { requirePermission } from "@/server/permissions/check";
import {
  listAssignableEmployees,
  listCategories,
  listInstancesForFarmDate,
  listTemplates,
} from "@/server/tasks/service";

export default async function TasksAdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ generated?: string }>;
}) {
  try {
    await requirePermission("task_template.read");
  } catch {
    redirect("/login");
  }

  const params = searchParams ? await searchParams : {};
  const [categories, templates, employees, todayTasks] = await Promise.all([
    listCategories(),
    listTemplates(),
    listAssignableEmployees(),
    listInstancesForFarmDate(farmDateKey()),
  ]);

  return (
    <PageShell width="wide">
      <PageHeader
        eyebrow="Admin"
        title="Tasks"
        description="Categories, templates, schedules, and today's generated work."
        actions={
          <form action={generateTasksAction}>
            <Button type="submit">Generate next 7 days</Button>
          </form>
        }
      />

      {params.generated != null ? (
        <Panel className="animate-rise">
          <p className="text-sm text-primary">
            Generated {params.generated} new task instance(s). Existing occurrences were skipped.
          </p>
        </Panel>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2 animate-rise-delay-1">
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">Add category</h2>
          <CreateCategoryForm />
          {categories.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No categories yet"
              hint="Add one above — e.g. Milking or Feeding — then create templates."
            />
          ) : (
            <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
              {categories.map((c) => (
                <li key={c.id} className="rounded-lg border border-border/50 bg-secondary/30 px-3 py-2">
                  {c.name} <span className="text-primary/80">({c.code})</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">Add template</h2>
          {categories.length === 0 || employees.length === 0 ? (
            <EmptyState
              title="Almost ready"
              hint={
                categories.length === 0 && employees.length === 0
                  ? "Add a category here and at least one employee first."
                  : categories.length === 0
                    ? "Add a category on the left first."
                    : "Add an employee under Admin → Employees first."
              }
            />
          ) : (
            <CreateTemplateForm categories={categories} employees={employees} />
          )}
        </Panel>
      </div>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">Templates ({templates.length})</h2>
        </div>
        {templates.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title="No task templates yet"
              hint="Create a template above, then hit Generate to put work on today’s list."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {templates.map((t) => (
              <li key={t.id} className="px-4 py-3.5 sm:px-6">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-muted-foreground">
                  {t.categoryName} · {t.isActive ? "Active" : "Archived"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            Today ({farmDateKey()}) · {todayTasks.length} tasks
          </h2>
        </div>
        {todayTasks.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title="Nothing scheduled today"
              hint="Create a template, then click Generate next 7 days."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {todayTasks.map((task) => (
              <li key={task.id} className="px-4 py-3.5 sm:px-6">
                <p className="font-medium">{task.name}</p>
                <p className="text-sm text-muted-foreground">
                  {task.categoryName} · {task.status} ·{" "}
                  {new Date(task.dueStartAt).toLocaleTimeString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  –
                  {new Date(task.dueEndAt).toLocaleTimeString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  IST
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </PageShell>
  );
}
