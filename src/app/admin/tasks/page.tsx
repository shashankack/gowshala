import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import {
  AdminTasksWorkspace,
  type AdminTodayTask,
} from "@/features/tasks/admin-tasks-workspace";
import { generateTasksAction } from "@/features/tasks/actions";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { listConfirmedProofIdsByTaskIds } from "@/server/proof/service";
import { requirePermission } from "@/server/permissions/check";
import {
  listAssignableEmployees,
  listCategories,
  listInstancesForFarmDate,
  listTemplatesForEditor,
} from "@/server/tasks/service";

function formatWindow(startIso: string, endIso: string) {
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  };
  return `${new Date(startIso).toLocaleTimeString("en-IN", opts)}–${new Date(endIso).toLocaleTimeString("en-IN", opts)} IST`;
}

export default async function TasksAdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ generated?: string; deleted?: string; error?: string }>;
}) {
  try {
    await requirePermission("task_template.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const params = searchParams ? await searchParams : {};
  const farmDate = farmDateKey();
  const deletedKey =
    params.deleted === "category"
      ? "admin.tasks.deletedCategoryBanner"
      : params.deleted === "template"
        ? "admin.tasks.deletedTemplateBanner"
        : params.deleted === "task"
          ? "admin.tasks.deletedTaskBanner"
          : null;
  const errorMessage =
    params.error && (params.error.startsWith("errors.") || params.error.startsWith("admin."))
      ? t(params.error)
      : params.error
        ? t("errors.tasks.failedDeleteGeneric")
        : null;
  const [categories, templates, employees, todayRaw] = await Promise.all([
    listCategories(),
    listTemplatesForEditor(),
    listAssignableEmployees(),
    listInstancesForFarmDate(farmDate),
  ]);
  const proofByTask = await listConfirmedProofIdsByTaskIds(todayRaw.map((task) => task.id));

  const todayTasks: AdminTodayTask[] = todayRaw.map((task) => ({
    id: task.id,
    name: task.name,
    instructions: task.instructions,
    categoryName: task.categoryName,
    status: task.status,
    dueStartAt: task.dueStartAt,
    dueEndAt: task.dueEndAt,
    proofType: task.proofType,
    timeWindow: formatWindow(task.dueStartAt, task.dueEndAt),
    proofId: proofByTask.get(task.id) ?? null,
  }));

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

      {deletedKey ? (
        <Panel className="animate-rise">
          <p className="text-sm text-primary">{t(deletedKey)}</p>
        </Panel>
      ) : null}

      {errorMessage ? (
        <Panel className="animate-rise">
          <p className="text-sm text-destructive">{errorMessage}</p>
        </Panel>
      ) : null}

      <div className="animate-rise-delay-1">
        <AdminTasksWorkspace
          categories={categories.map((c) => ({ id: c.id, name: c.name, code: c.code }))}
          templates={templates}
          employees={employees}
          todayTasks={todayTasks}
          farmDate={farmDate}
          templatePrereqHint={templatePrereqHint}
        />
      </div>
    </PageShell>
  );
}
