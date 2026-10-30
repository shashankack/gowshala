import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { TaskWorkspace } from "@/features/worker/task-workspace";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { getWorkerTask } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeTaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string }>;
}) {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const task = await getWorkerTask(user.id, id);
  const t = await getTranslator();
  if (!task) {
    return (
      <>
        <BackBar title={t("worker.nav.tasks")} href="/employee/tasks" />
        <WorkerMain>
          <p className="text-sm text-[#5c675c]">{t("errors.tasks.taskNotFound")}</p>
        </WorkerMain>
      </>
    );
  }

  const error = query.error?.startsWith("errors.") ? query.error : null;

  return (
    <>
      <BackBar title={t("worker.nav.tasks")} href="/employee/tasks" />
      <WorkerMain>
        <TaskWorkspace task={task} error={error} />
      </WorkerMain>
    </>
  );
}
