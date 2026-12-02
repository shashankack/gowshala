import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { milkBoardForTask } from "@/features/milk/for-task";
import { TaskWorkspace } from "@/features/worker/task-workspace";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { WorkerTask } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function EmployeeTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string }>;
}) {
  await requirePermissionMe("task_instance.read");

  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const task = await apiData<WorkerTask | null>("/api/v1/worker", { view: "task", id });
  const t = await getTranslator();
  if (!task) {
    return (
      <>
        <WorkerBackBar title={t("worker.nav.tasks")} href="/employee/tasks" />
        <WorkerMain>
          <p className="text-sm text-muted-foreground">{t("errors.tasks.taskNotFound")}</p>
        </WorkerMain>
      </>
    );
  }

  const error = query.error?.startsWith("errors.") ? query.error : null;
  const milk = await milkBoardForTask(task);

  return (
    <>
      <WorkerBackBar title={t("worker.nav.tasks")} href="/employee/tasks" />
      <WorkerMain>
        <TaskWorkspace task={task} error={error} milk={milk} />
      </WorkerMain>
    </>
  );
}
