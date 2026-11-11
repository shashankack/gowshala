import Link from "next/link";

import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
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
          <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("worker.history.none")}</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.id}>
                <Link href={`/employee/task/${task.id}`} className="block rounded-2xl bg-[#fffdf7] px-4 py-3">
                  <p className="font-semibold text-[#214b3a]">{task.name}</p>
                  <p className="text-sm text-[#7c8775]">{farmTimeLabel(task.dueStartAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </WorkerMain>
    </>
  );
}
