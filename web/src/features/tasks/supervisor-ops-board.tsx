"use client";

import { AlertTriangle, CheckCircle2, ChevronRight, ClipboardList, Video } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { Panel } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PendingButton } from "@/components/ui/pending-button";
import { Modal } from "@/components/ui/modal";
import { ProofVideo } from "@/features/proof/proof-video";
import { verifyTaskAction } from "@/features/tasks/actions";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export type SupervisorOpsTask = {
  id: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  graceUntilAt: string;
  proofType: string;
  timeWindow: string;
  proofId: string | null;
  assigneeLabel: string;
};

function statusLabel(t: (key: string) => string, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

function isCompletedStatus(status: string) {
  return ["COMPLETED", "VERIFIED", "SUBMITTED"].includes(status);
}

function SummaryChip({
  label,
  count,
  tone = "default",
}: {
  label: string;
  count: number;
  tone?: "default" | "warn" | "ok";
}) {
  return (
    <Card
      className={cn(
        "gap-0 rounded-xl px-3 py-2.5 shadow-none",
        tone === "warn" && "border-accent/40 bg-accent/20",
        tone === "ok" && "border-primary/30 bg-primary-soft",
        tone === "default" && "border-border/60 bg-secondary/30",
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{count}</p>
    </Card>
  );
}

function OpsTaskRow({
  task,
  compact = false,
  canVerify = false,
}: {
  task: SupervisorOpsTask;
  compact?: boolean;
  canVerify?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const showVerify = canVerify && task.status === "COMPLETED";

  return (
    <>
      <li
        className={cn(
          "flex items-center gap-3 px-4 py-3 sm:px-6",
          compact && "bg-secondary/15",
        )}
      >
        {compact ? (
          <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden />
        ) : task.status === "OVERDUE" ? (
          <AlertTriangle className="size-5 shrink-0 text-accent-foreground dark:text-accent" aria-hidden />
        ) : (
          <ClipboardList className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{task.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {task.assigneeLabel} · {statusLabel(t, task.status)} · {task.timeWindow}
          </p>
          {!compact && task.proofType === "VIDEO" && !task.proofId ? (
            <p className="mt-0.5 text-xs text-accent-foreground dark:text-accent">
              {t("supervisor.proofPending")}
            </p>
          ) : null}
          {!compact && task.proofId ? (
            <p className="mt-0.5 text-xs font-medium text-primary">{t("supervisor.proofReady")}</p>
          ) : null}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
          {t("supervisor.viewTask")}
        </Button>
      </li>

      <Modal open={open} onClose={() => setOpen(false)} title={task.name} size="lg">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {task.categoryName} · {task.assigneeLabel} · {statusLabel(t, task.status)} · {task.timeWindow}
          </p>
          {task.instructions ? (
            <p className="text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("supervisor.noInstructions")}</p>
          )}

          {task.proofId ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary/80">
                {t("proof.watch")}
              </p>
              <ProofVideo
                proofId={task.proofId}
                controls
                className="aspect-video w-full rounded-lg bg-black object-contain"
              />
            </div>
          ) : task.proofType === "VIDEO" ? (
            <p className="text-sm text-muted-foreground">{t("supervisor.proofPending")}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("supervisor.noProofRequired")}</p>
          )}

          {showVerify ? (
            <form action={verifyTaskAction}>
              <input type="hidden" name="taskId" value={task.id} />
              <PendingButton type="submit" size="sm" pendingLabel={t("common.saving")}>
                {t("supervisor.verifyWork")}
              </PendingButton>
            </form>
          ) : null}
        </div>
      </Modal>
    </>
  );
}

function CollapsedSection({
  title,
  summary,
  emptyHint,
  tasks,
  canVerify,
}: {
  title: string;
  summary: string;
  emptyHint: string;
  tasks: SupervisorOpsTask[];
  canVerify?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-t border-border/60">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="h-auto w-full justify-between gap-3 whitespace-normal rounded-none px-4 py-3 text-left font-normal sm:px-6"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {tasks.length === 0 ? emptyHint : summary}
          </p>
        </div>
        <ChevronRight
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform duration-200",
            expanded && "rotate-90",
          )}
          aria-hidden
        />
      </Button>
      {expanded && tasks.length > 0 ? (
        <ul className="divide-y divide-border/40 border-t border-border/40">
          {tasks.map((task) => (
            <OpsTaskRow key={task.id} task={task} compact canVerify={canVerify} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function SupervisorOpsBoard({
  tasks,
  farmDate,
  canVerify,
}: {
  tasks: SupervisorOpsTask[];
  farmDate: string;
  canVerify: boolean;
}) {
  const t = useT();

  const buckets = useMemo(() => {
    const nowMs = Date.now();
    const overdue: SupervisorOpsTask[] = [];
    const dueNow: SupervisorOpsTask[] = [];
    const upcoming: SupervisorOpsTask[] = [];
    const completed: SupervisorOpsTask[] = [];

    for (const task of tasks) {
      if (isCompletedStatus(task.status)) {
        completed.push(task);
        continue;
      }
      if (task.status === "OVERDUE" || nowMs > new Date(task.graceUntilAt).getTime()) {
        overdue.push(task);
        continue;
      }
      const start = new Date(task.dueStartAt).getTime();
      const end = new Date(task.dueEndAt).getTime();
      if (nowMs >= start && nowMs <= end) dueNow.push(task);
      else if (nowMs < start) upcoming.push(task);
      else dueNow.push(task);
    }

    const attention = [...overdue, ...dueNow];
    const proofsReady = tasks.filter((task) => Boolean(task.proofId));
    const toVerify = completed.filter((task) => task.status === "COMPLETED");

    return { overdue, dueNow, upcoming, completed, attention, proofsReady, toVerify };
  }, [tasks]);

  return (
    <div className="space-y-6">
      <Panel>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
          {t("supervisor.boardHeading", { farmDate })}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <SummaryChip label={t("supervisor.statOverdue")} count={buckets.overdue.length} tone="warn" />
          <SummaryChip label={t("supervisor.statDueNow")} count={buckets.dueNow.length} />
          <SummaryChip label={t("supervisor.statUpcoming")} count={buckets.upcoming.length} />
          <SummaryChip label={t("supervisor.statCompleted")} count={buckets.completed.length} tone="ok" />
        </div>
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-3 sm:px-6">
          <h2 className="font-display text-lg font-semibold">
            {t("supervisor.attentionHeading", { count: buckets.attention.length })}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("supervisor.attentionHint")}</p>
        </div>
        {buckets.attention.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState
              title={t("supervisor.attentionEmptyTitle")}
              hint={t("supervisor.attentionEmptyHint")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {buckets.attention.map((task) => (
              <OpsTaskRow key={task.id} task={task} canVerify={canVerify} />
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="!p-0 overflow-hidden">
        <div className="flex items-start gap-3 border-b border-border/60 px-4 py-3 sm:px-6">
          <Video className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <div>
            <h2 className="font-display text-lg font-semibold">
              {t("supervisor.proofsHeading", { count: buckets.proofsReady.length })}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("supervisor.proofsHint")}</p>
          </div>
        </div>
        {buckets.proofsReady.length === 0 ? (
          <div className="px-4 py-6 sm:px-6">
            <EmptyState title={t("supervisor.proofsEmptyTitle")} hint={t("supervisor.proofsEmptyHint")} />
          </div>
        ) : (
          <ul className="divide-y divide-border/50">
            {buckets.proofsReady.map((task) => (
              <OpsTaskRow key={task.id} task={task} canVerify={canVerify} />
            ))}
          </ul>
        )}
        <CollapsedSection
          title={t("supervisor.awaitingVerifyHeading", { count: buckets.toVerify.length })}
          summary={t("supervisor.awaitingVerifySummary", { count: buckets.toVerify.length })}
          emptyHint={t("supervisor.awaitingVerifyEmpty")}
          tasks={buckets.toVerify}
          canVerify={canVerify}
        />
        <CollapsedSection
          title={t("supervisor.completedHeading", { count: buckets.completed.length })}
          summary={t("supervisor.completedSummary", { count: buckets.completed.length })}
          emptyHint={t("supervisor.completedEmpty")}
          tasks={buckets.completed}
          canVerify={canVerify}
        />
        <CollapsedSection
          title={t("supervisor.upcomingHeading", { count: buckets.upcoming.length })}
          summary={t("supervisor.upcomingSummary", { count: buckets.upcoming.length })}
          emptyHint={t("supervisor.upcomingEmpty")}
          tasks={buckets.upcoming}
        />
      </Panel>
    </div>
  );
}
