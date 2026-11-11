import Link from "next/link";

import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { Card } from "@/components/ui/card";
import { farmTimeLabel, isTaskDone } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { WorkerTask } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  await requirePermissionMe("task_instance.read");
  const t = await getTranslator();
  const day = await apiDataOr<{ tasks: WorkerTask[] } | null>("/api/v1/worker", { view: "today" }, null);
  const tasks = (day?.tasks ?? []).filter((task) => isTaskDone(task.status));

  return (
    <>
      <WorkerBackBar title={t("worker.history.title")} />
      <WorkerMain>
        {tasks.length === 0 ? (
          <Card className="px-4 py-6">
            <p className="text-sm text-muted-foreground">{t("worker.history.none")}</p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.id}>
                <Link href={`/employee/task/${task.id}`} className="block">
                  <Card className="gap-0 px-4 py-3 transition-colors hover:bg-secondary">
                    <p className="font-semibold text-primary">{task.name}</p>
                    <p className="text-sm text-muted-foreground">{farmTimeLabel(task.dueStartAt)}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </WorkerMain>
    </>
  );
}
