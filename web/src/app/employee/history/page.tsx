import Link from "next/link";

import { WorkerBackBar, WorkerMain } from "@/components/worker/shell";
import { Card } from "@/components/ui/card";
import { ProofVideo } from "@/features/proof/proof-video";
import { farmTimeLabel, isTaskDone, splitTaskNote } from "@/features/worker/format";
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
            {tasks.map((task) => {
              const note = splitTaskNote(task.note);
              const clips = [task.beforeProofId, task.afterProofId ?? task.primaryProofId].filter(
                (id): id is string => Boolean(id),
              );
              return (
                <li key={task.id}>
                  <Link href={`/employee/task/${task.id}`} className="block">
                    <Card className="gap-0 px-4 py-3 transition-colors hover:bg-secondary">
                      <p className="font-semibold text-primary">{task.name}</p>
                      <p className="text-sm text-muted-foreground">{farmTimeLabel(task.dueStartAt)}</p>
                      {note.amount || note.text ? (
                        <p className="mt-1 text-sm text-foreground/80">
                          {note.amount}
                          {note.amount && note.text ? " · " : ""}
                          {note.text}
                        </p>
                      ) : null}
                      {clips.length > 0 ? (
                        <div className="mt-2 flex gap-2">
                          {clips.map((id) => (
                            <ProofVideo
                              key={id}
                              proofId={id}
                              muted
                              controls={false}
                              className="h-14 w-14 rounded-lg bg-black object-cover"
                            />
                          ))}
                        </div>
                      ) : null}
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </WorkerMain>
    </>
  );
}
