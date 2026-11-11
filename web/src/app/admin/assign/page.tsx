import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Card } from "@/components/ui/card";
import { AssignForm } from "@/features/owner/assign-form";
import { farmTimeLabel, isTaskDone } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { FarmOpsTask, HerdCow } from "@/types/domain";

type Assignable = { userId: string; displayName: string; employeeCode: string | null };

export const dynamic = "force-dynamic";

export default async function AssignPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireOwnerMe();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const [workers, cows, board] = await Promise.all([
    apiData<Assignable[]>("/api/v1/owner", { view: "assignable" }),
    apiData<HerdCow[]>("/api/v1/worker", { view: "herd" }),
    apiData<FarmOpsTask[]>("/api/v1/tasks", { view: "board", date: farmDateKey() }),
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
          <h2 className="font-display text-2xl text-primary">{t("owner.assign.recent")}</h2>
          {board.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("owner.assign.none")}</p>
          ) : (
            <ul className="space-y-2">
              {board.slice(0, 8).map((task) => (
                <li key={task.id}>
                  <Card className="gap-0 px-4 py-3">
                    <p className="font-semibold text-primary">{task.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {farmTimeLabel(task.dueStartAt)} ·{" "}
                      {isTaskDone(task.status) ? t("owner.assign.doneByWorker") : t("owner.assign.waiting")}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </OwnerMain>
    </>
  );
}
