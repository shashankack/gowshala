import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { generateTasksAction } from "@/features/tasks/actions";
import { CreateCategoryForm, CreateTemplateForm } from "@/features/tasks/forms";
import { farmDateKey } from "@/lib/formatting/farm-time";
import type { Translator } from "@/i18n/get-dictionary";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  listAssignableEmployees,
  listCategories,
  listInstancesForFarmDate,
  listTemplates,
} from "@/server/tasks/service";

function statusLabel(t: Translator, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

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

  const t = await getTranslator();
  const params = searchParams ? await searchParams : {};
  const farmDate = farmDateKey();
  const [categories, templates, employees, todayTasks] = await Promise.all([
    listCategories(),
    listTemplates(),
    listAssignableEmployees(),
    listInstancesForFarmDate(farmDate),
  ]);

  const templatePrereqHint =
    categories.length === 0 && employees.length === 0
      ? t("admin.tasks.emptyTemplatePrereqBoth")
      : categories.length === 0
        ? t("admin.tasks.emptyTemplatePrereqCategory")
        : t("admin.tasks.emptyTemplatePrereqEmployee");

  return (
    <PageShell width="wide">
      <PageHeader
        eyebrow={t("admin.tasks.eyebrow")}
        title={t("admin.tasks.title")}
        description={t("admin.tasks.description")}
        actions={
          <form action={generateTasksAction}>
            <Button type="submit">{t("admin.tasks.generateButton")}</Button>
          </form>
        }
      />

      {params.generated != null ? (
        <Panel className="animate-rise">
          <p className="text-sm text-primary">
            {t("admin.tasks.generatedBanner", { count: params.generated })}
          </p>
        </Panel>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2 animate-rise-delay-1">
        <Panel>
          <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.tasks.addCategoryHeading")}</h2>
          <CreateCategoryForm />
          {categories.length === 0 ? (
            <EmptyState
              className="mt-4"
              title={t("admin.tasks.emptyCategoriesTitle")}
              hint={t("admin.tasks.emptyCategoriesHint")}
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
          <h2 className="mb-4 font-display text-lg font-semibold">{t("admin.tasks.addTemplateHeading")}</h2>
          {categories.length === 0 || employees.length === 0 ? (
            <EmptyState title={t("admin.tasks.emptyTemplatePrereqTitle")} hint={templatePrereqHint} />
          ) : (
            <CreateTemplateForm categories={categories} employees={employees} />
          )}
        </Panel>
      </div>

      <Panel className="animate-rise-delay-2 !p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.tasks.templatesHeading", { count: templates.length })}
          </h2>
        </div>
        {templates.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("admin.tasks.emptyTemplatesTitle")}
              hint={t("admin.tasks.emptyTemplatesHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {templates.map((template) => (
              <li key={template.id} className="px-4 py-3.5 sm:px-6">
                <p className="font-medium">{template.name}</p>
                <p className="text-sm text-muted-foreground">
                  {t("admin.tasks.templateMeta", {
                    categoryName: template.categoryName,
                    status: template.isActive ? t("common.active") : t("common.archived"),
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("admin.tasks.todayHeading", { farmDate, count: todayTasks.length })}
          </h2>
        </div>
        {todayTasks.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState title={t("admin.tasks.emptyTodayTitle")} hint={t("admin.tasks.emptyTodayHint")} />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {todayTasks.map((task) => (
              <li key={task.id} className="px-4 py-3.5 sm:px-6">
                <p className="font-medium">{task.name}</p>
                <p className="text-sm text-muted-foreground">
                  {task.categoryName} · {statusLabel(t, task.status)} ·{" "}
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
