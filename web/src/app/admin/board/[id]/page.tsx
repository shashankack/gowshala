import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProofWatchButton } from "@/features/proof/proof-watch-button";
import { verifyTaskAction } from "@/features/tasks/actions";
import { categoryTone, farmTimeLabel } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { FarmOpsTask } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerTaskPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwnerMe();
  const { id } = await params;
  const t = await getTranslator();
  const task = await apiData<FarmOpsTask | null>("/api/v1/owner", { view: "task", id });
  if (!task) {
    return (
      <>
        <OwnerBackBar title={t("owner.tasks.title")} href="/admin/board" />
        <OwnerMain>
          <p className="text-sm text-muted-foreground">{t("errors.tasks.taskNotFound")}</p>
        </OwnerMain>
      </>
    );
  }
  // The Worker API exposes the first confirmed proof id only (no per-phase listing).
  const proofs = task.proofId ? [{ id: task.proofId, phase: "PRIMARY" }] : [];
  const done = ["COMPLETED", "VERIFIED", "SUBMITTED"].includes(task.status);

  return (
    <>
      <OwnerBackBar title={t("owner.tasks.title")} href="/admin/board" />
      <OwnerMain>
        <Card className="gap-0 overflow-hidden py-0">
          <div className={`h-36 ${categoryTone(task.categoryName)}`} />
          <div className="space-y-3 p-4">
            <h1 className="font-display text-3xl text-primary">{task.name}</h1>
            <p className="text-sm text-muted-foreground">
              {farmTimeLabel(task.dueStartAt)} · {t(`status.${task.status}`)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("owner.task.doneBy")}: {task.assignees.map((person) => person.displayName).join(", ") || t("owner.task.notDone")}
            </p>
            <h2 className="font-semibold text-primary">{t("owner.task.about")}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{task.instructions || t("supervisor.noInstructions")}</p>
            {proofs.length > 0 ? (
              <div className="space-y-2">
                <p className="font-semibold text-primary">{t("owner.task.beforeAfter")}</p>
                {proofs.map((proof) => (
                  <div key={proof.id} className="flex items-center justify-between rounded-2xl bg-secondary px-3 py-2">
                    <span className="text-sm font-semibold capitalize text-primary">{proof.phase.toLowerCase()}</span>
                    <ProofWatchButton proofId={proof.id} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{done ? t("owner.task.notDone") : t("supervisor.proofPending")}</p>
            )}
            {task.status === "COMPLETED" ? (
              <form action={verifyTaskAction}>
                <input type="hidden" name="taskId" value={task.id} />
                <input type="hidden" name="returnTo" value={`/admin/board/${task.id}`} />
                <Button type="submit" size="lg" className="w-full">
                  {t("supervisor.verifyWork")}
                </Button>
              </form>
            ) : null}
          </div>
        </Card>
      </OwnerMain>
    </>
  );
}
