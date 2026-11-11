import { WorkerMain } from "@/components/worker/shell";
import { TaskSchedule } from "@/features/worker/task-schedule";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { WorkerCatalogItem } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function EmployeeTasksPage() {
  await requirePermissionMe("task_instance.read");

  const items = await apiDataOr<WorkerCatalogItem[]>("/api/v1/worker", { view: "catalog" }, []);

  return (
    <WorkerMain>
      <TaskSchedule items={items} />
    </WorkerMain>
  );
}
