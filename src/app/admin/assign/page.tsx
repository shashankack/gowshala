import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { AssignForm } from "@/features/owner/assign-form";
import { farmTimeLabel, isTaskDone } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { requireOwnerPage } from "@/server/owner/guard";
import { listAssignableEmployees } from "@/server/owner/service";
import { listFarmOpsBoard } from "@/server/tasks/service";
import { listHerd } from "@/server/worker/service";

export const revalidate = 0;

export default async function AssignPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireOwnerPage();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const [workers, cows, board] = await Promise.all([
    listAssignableEmployees(),
    listHerd(),
    listFarmOpsBoard(farmDateKey()),
  ]);

  return (
    <>
      <OwnerBackBar title={t("owner.assign.title")} />
      <OwnerMain>
        <AssignForm
          workers={workers}
          cows={cows}
          saved={query.saved === "1"}
          error={query.error?.startsWith("errors.") ? query.error : null}
        />
        <section className="space-y-2">
          <h2 className="font-display text-2xl text-[#214b3a]">{t("owner.assign.recent")}</h2>
          {board.length === 0 ? (
            <p className="text-sm text-[#7c8775]">{t("owner.assign.none")}</p>
          ) : (
            <ul className="space-y-2">
              {board.slice(0, 8).map((task) => (
                <li key={task.id} className="rounded-2xl bg-[#fffdf7] px-4 py-3">
                  <p className="font-semibold text-[#214b3a]">{task.name}</p>
                  <p className="text-sm text-[#5c675c]">
                    {farmTimeLabel(task.dueStartAt)} ·{" "}
                    {isTaskDone(task.status) ? t("owner.assign.doneByWorker") : t("owner.assign.waiting")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </OwnerMain>
    </>
  );
}
