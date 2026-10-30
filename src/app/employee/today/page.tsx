import { redirect } from "next/navigation";

import { WorkerMain } from "@/components/worker/shell";
import { TodayBoard } from "@/features/worker/today-board";
import { farmDayLabel } from "@/features/worker/format";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { greetingKey, listWorkerDay } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeTodayPage() {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const farmDate = farmDateKey();
  let tasks: Awaited<ReturnType<typeof listWorkerDay>> = [];
  try {
    tasks = await listWorkerDay(user.id, farmDate);
  } catch {
    tasks = [];
  }

  return (
    <WorkerMain>
      <TodayBoard
        tasks={tasks}
        greeting={t(greetingKey())}
        dateLabel={farmDayLabel(farmDate)}
        name={user.displayName.split(" ")[0] || user.displayName}
        t={t}
      />
    </WorkerMain>
  );
}
