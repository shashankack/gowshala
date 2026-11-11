import { WorkerMain } from "@/components/worker/shell";
import { TodayBoard } from "@/features/worker/today-board";
import { farmDayLabel } from "@/features/worker/format";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import type { WorkerTask } from "@/types/domain";

export const dynamic = "force-dynamic";

type TodayResponse = {
  tasks: WorkerTask[];
  greetingKey: string;
  farmDate: string;
  displayName: string;
};

export default async function EmployeeTodayPage() {
  const me = await requirePermissionMe("task_instance.read");

  const t = await getTranslator();
  const farmDate = farmDateKey();

  let today: TodayResponse = {
    tasks: [],
    greetingKey: "worker.greeting.morning",
    farmDate,
    displayName: me.user.displayName,
  };
  try {
    today = await apiGet<TodayResponse>("/api/v1/worker", { view: "today", date: farmDate });
  } catch {
    /* keep the screen up with an empty day */
  }

  const displayName = today.displayName || me.user.displayName;

  return (
    <WorkerMain>
      <TodayBoard
        tasks={today.tasks}
        greeting={t(today.greetingKey)}
        dateLabel={farmDayLabel(farmDate)}
        name={displayName.split(" ")[0] || displayName}
        t={t}
      />
    </WorkerMain>
  );
}
