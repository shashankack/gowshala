import { WorkerMain } from "@/components/worker/shell";
import { DoneSplash } from "@/features/worker/done-splash";
import { TodayBoard } from "@/features/worker/today-board";
import { farmDayLabel } from "@/features/worker/format";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { getTranslator } from "@/i18n/server";
import { afterGate, requirePermissionMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import type { WorkerTask } from "@/types/domain";

export const dynamic = "force-dynamic";

type TodayResponse = {
  tasks: WorkerTask[];
  greetingKey: string;
  farmDate: string;
  displayName: string;
};

export default async function EmployeeTodayPage({
  searchParams,
}: {
  searchParams?: Promise<{ done?: string }>;
}) {
  const farmDate = farmDateKey();
  const session = requirePermissionMe("task_instance.read");
  const todayPromise = afterGate(
    session,
    apiGet<TodayResponse>("/api/v1/worker", { view: "today", date: farmDate }).catch(() => null),
  );
  const me = await session;
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const loaded = await todayPromise;

  const today: TodayResponse = loaded ?? {
    tasks: [],
    greetingKey: "worker.greeting.morning",
    farmDate,
    displayName: me.user.displayName,
  };

  const displayName = today.displayName || me.user.displayName;

  return (
    <WorkerMain>
      {query.done === "1" ? <DoneSplash message={t("worker.task.done")} /> : null}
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
