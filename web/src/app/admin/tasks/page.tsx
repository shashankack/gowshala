import type { ComponentProps } from "react";

import { DayCalendar } from "@/components/admin/day-calendar";
import { OwnerBackBar } from "@/components/owner/shell";
import { PageHeader, PageShell, Panel } from "@/components/layout/page-shell";
import { StatusAlert } from "@/components/ui/status-alert";
import {
  AdminTasksWorkspace,
  type AdminTodayTask,
} from "@/features/tasks/admin-tasks-workspace";
import { readFarmDate } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { FarmOpsTask } from "@/types/domain";

export const dynamic = "force-dynamic";

type WorkspaceProps = ComponentProps<typeof AdminTasksWorkspace>;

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
  searchParams?: Promise<{
    deleted?: string;
    error?: string;
    activated?: string;
    date?: string;
  }>;
}) {
  const query = searchParams ? await searchParams : {};
  const farmDate = readFarmDate(query.date);
  const workspacePromise = afterGate(
    requirePermissionMe("task_template.read"),
    Promise.all([
      apiDataOr<{ id: string; name: string; code: string }[]>("/api/v1/tasks", { view: "categories" }, []),
      apiDataOr<WorkspaceProps["templates"]>("/api/v1/tasks", { view: "templates" }, []),
      apiDataOr<WorkspaceProps["employees"]>("/api/v1/tasks", { view: "assignable" }, []),
      apiDataOr<FarmOpsTask[]>("/api/v1/tasks", { view: "board", date: farmDate }, []),
    ]),
  );

  const t = await getTranslator();
  const params = query;
  const deletedKey =
    params.deleted === "category"
      ? "admin.tasks.deletedCategoryBanner"
      : params.deleted === "template"
        ? "admin.tasks.deletedTemplateBanner"
        : params.deleted === "task"
          ? "admin.tasks.deletedTaskBanner"
          : null;
  const activatedKey =
    params.activated === "1"
      ? "admin.tasks.activatedBanner"
      : params.activated === "0"
        ? "admin.tasks.deactivatedBanner"
        : null;
  const errorMessage =
    params.error && (params.error.startsWith("errors.") || params.error.startsWith("admin."))
      ? t(params.error)
      : params.error
        ? t("errors.tasks.failedDeleteGeneric")
        : null;

  const [categories, templates, employees, todayRaw] = await workspacePromise;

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
    proofId: task.proofId ?? null,
  }));

  const templatePrereqHint =
    categories.length === 0 && employees.length === 0
      ? t("admin.tasks.emptyTemplatePrereqBoth")
      : categories.length === 0
        ? t("admin.tasks.emptyTemplatePrereqCategory")
        : t("admin.tasks.emptyTemplatePrereqEmployee");

  return (
    <>
      <OwnerBackBar title={t("admin.tasks.title")} href="/admin/settings" />
      <PageShell width="wide">
        <PageHeader
          eyebrow={t("admin.tasks.eyebrow")}
          title={t("admin.tasks.title")}
          description={t("admin.tasks.description")}
        />

        {deletedKey ? (
          <Panel className="animate-rise">
            <p className="text-sm text-primary">{t(deletedKey)}</p>
          </Panel>
        ) : null}

        {activatedKey ? (
          <Panel className="animate-rise">
            <p className="text-sm text-primary">{t(activatedKey)}</p>
          </Panel>
        ) : null}

        {errorMessage ? (
          <StatusAlert tone="error" className="animate-rise">
            {errorMessage}
          </StatusAlert>
        ) : null}

        <DayCalendar
          date={farmDate}
          preserve={{ deleted: params.deleted, error: params.error, activated: params.activated }}
        />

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
    </>
  );
}
