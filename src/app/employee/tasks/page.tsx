import { redirect } from "next/navigation";

import { WorkerMain } from "@/components/worker/shell";
import { TaskSchedule } from "@/features/worker/task-schedule";
import { requirePermission } from "@/server/permissions/check";
import { listWorkerCatalog } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeTasksPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  let items: Awaited<ReturnType<typeof listWorkerCatalog>> = [];
  try {
    items = await listWorkerCatalog(user.id);
  } catch {
    items = [];
  }

  return (
    <WorkerMain>
      <TaskSchedule items={items} />
    </WorkerMain>
  );
}
