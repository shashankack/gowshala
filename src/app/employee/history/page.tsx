import Link from "next/link";
import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { farmTimeLabel, isTaskDone } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { listWorkerDay } from "@/server/worker/service";

export const revalidate = 0;

export default async function HistoryPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }
  const t = await getTranslator();
  const tasks = (await listWorkerDay(user.id)).filter((task) => isTaskDone(task.status));

  return (
    <>
      <BackBar title={t("worker.history.title")} />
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
