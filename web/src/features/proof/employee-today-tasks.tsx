"use client";

import { CheckCircle2, ChevronDown, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { Panel } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { EmployeeTaskActions } from "@/features/proof/employee-task-actions";
import { ProofVideo } from "@/features/proof/proof-video";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export type EmployeeTodayTask = {
  id: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  proofType: string;
  proofMinSeconds: number;
  proofMaxSeconds: number;
  confirmedProofId: string | null;
  timeWindow: string;
};

type ActiveSectionKey = "overdue" | "dueNow" | "upcoming";

const ACTIVE_SECTIONS: {
  key: ActiveSectionKey;
  titleKey: string;
  hintKey: string;
  sectionNameKey: string;
}[] = [
  {
    key: "overdue",
    titleKey: "employee.today.sectionOverdue",
    hintKey: "employee.today.hintOverdue",
    sectionNameKey: "employee.today.sectionOverdue",
  },
  {
    key: "dueNow",
    titleKey: "employee.today.sectionDueNow",
    hintKey: "employee.today.hintDueNow",
    sectionNameKey: "employee.today.sectionDueNow",
  },
  {
    key: "upcoming",
    titleKey: "employee.today.sectionUpcoming",
    hintKey: "employee.today.hintUpcoming",
    sectionNameKey: "employee.today.sectionUpcoming",
  },
];

function statusLabel(t: (key: string) => string, status: string) {
  const key = `status.${status}`;
  const label = t(key);
  return label === key ? status : label;
}

function ActiveTaskItem({
  task,
  open,
  onToggle,
}: {
  task: EmployeeTodayTask;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const needsProof = task.proofType === "VIDEO";
  const [proofConfirmed, setProofConfirmed] = useState(Boolean(task.confirmedProofId));
  const [proofId, setProofId] = useState<string | null>(task.confirmedProofId);

  return (
    <li>
    <Card
      className={cn(
        "gap-0 overflow-hidden rounded-2xl py-0 shadow-none",
        open
          ? "border-accent/50 bg-accent/20"
          : "border-border/70 bg-card",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={onToggle}
        aria-expanded={open}
        className="h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-none px-4 py-3.5 text-left font-normal"
      >
        <div className="min-w-0 flex-1 space-y-1">
          {open ? (
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-foreground/80">
              {t("employee.today.currentWork")}
            </p>
          ) : null}
          <p className="font-display text-lg font-semibold leading-snug">{task.name}</p>
          <p className="text-sm text-muted-foreground">
            {t("employee.today.taskMeta", {
              categoryName: task.categoryName,
              timeWindow: task.timeWindow,
              status: statusLabel(t, task.status),
            })}
          </p>
          {needsProof ? (
            <p className="text-xs font-semibold text-primary">
              {proofConfirmed
                ? t("employee.today.proofReady")
                : t("employee.today.videoProofNotice")}
            </p>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </Button>

      {open ? (
        <div className="space-y-3 border-t border-border/40 px-4 pb-4 pt-3">
          {task.instructions ? (
            <p className="text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
          ) : null}
          <EmployeeTaskActions
            taskId={task.id}
            status={task.status}
            proofType={task.proofType}
            proofMinSeconds={task.proofMinSeconds}
            proofMaxSeconds={task.proofMaxSeconds}
            initialProofConfirmed={proofConfirmed}
            initialProofId={proofId}
            onProofChange={(next) => {
              setProofConfirmed(next.confirmed);
              setProofId(next.proofId);
            }}
          />
        </div>
      ) : null}
    </Card>
    </li>
  );
}

function CompletedTaskRow({ task }: { task: EmployeeTodayTask }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const hasProof = Boolean(task.confirmedProofId);

  return (
    <>
      <li className="flex items-center gap-3 rounded-xl border border-border/50 bg-secondary/20 px-3 py-2.5">
        <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium leading-snug">{task.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {task.categoryName} · {task.timeWindow}
          </p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
          {t("employee.today.viewCompleted")}
        </Button>
      </li>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={task.name}
        size="sheet"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {t("employee.today.taskMeta", {
                categoryName: task.categoryName,
                timeWindow: task.timeWindow,
                status: statusLabel(t, task.status),
              })}
            </p>
            {task.instructions ? (
              <p className="text-sm leading-relaxed text-foreground/85">{task.instructions}</p>
            ) : null}
          </div>

          {hasProof && task.confirmedProofId ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary/80">
                {t("proof.watch")}
              </p>
              <ProofVideo
                proofId={task.confirmedProofId}
                controls
                className="aspect-[3/4] w-full rounded-lg bg-black object-contain"
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("employee.today.noProofOnCompleted")}</p>
          )}
        </div>
      </Modal>
    </>
  );
}

function CompletedSection({ tasks }: { tasks: EmployeeTodayTask[] }) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);

  return (
    <Panel className="space-y-3">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="h-auto w-full justify-between gap-3 whitespace-normal rounded-none p-0 text-left font-normal hover:bg-transparent"
      >
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
            {t("employee.today.sectionHeading", {
              title: t("employee.today.sectionCompleted"),
              count: tasks.length,
            })}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {tasks.length === 0
              ? t("employee.today.hintCompleted")
              : t("employee.today.completedSummary", { count: tasks.length })}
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

      {expanded ? (
        tasks.length === 0 ? (
          <EmptyState
            title={t("employee.today.emptySectionTitle", {
              section: t("employee.today.sectionCompleted").toLowerCase(),
            })}
            hint={t("employee.today.hintCompleted")}
          />
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <CompletedTaskRow key={task.id} task={task} />
            ))}
          </ul>
        )
      ) : null}
    </Panel>
  );
}

export function EmployeeTodayTasks({
  buckets,
}: {
  buckets: {
    overdue: EmployeeTodayTask[];
    dueNow: EmployeeTodayTask[];
    upcoming: EmployeeTodayTask[];
    completed: EmployeeTodayTask[];
  };
}) {
  const t = useT();

  const defaultOpenId = useMemo(() => {
    for (const meta of ACTIVE_SECTIONS) {
      const first = buckets[meta.key][0];
      if (first) return first.id;
    }
    return null;
  }, [buckets]);

  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  function toggle(taskId: string) {
    setOpenId((current) => (current === taskId ? null : taskId));
  }

  return (
    <div className="space-y-4">
      {ACTIVE_SECTIONS.map((meta) => {
        const tasks = buckets[meta.key];
        const sectionLabel = t(meta.sectionNameKey).toLowerCase();
        return (
          <Panel key={meta.key} className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
              {t("employee.today.sectionHeading", {
                title: t(meta.titleKey),
                count: tasks.length,
              })}
            </h2>
            {tasks.length === 0 ? (
              <EmptyState
                title={t("employee.today.emptySectionTitle", { section: sectionLabel })}
                hint={t(meta.hintKey)}
              />
            ) : (
              <ul className="space-y-2">
                {tasks.map((task) => (
                  <ActiveTaskItem
                    key={task.id}
                    task={task}
                    open={openId === task.id}
                    onToggle={() => toggle(task.id)}
                  />
                ))}
              </ul>
            )}
          </Panel>
        );
      })}

      <CompletedSection tasks={buckets.completed} />
    </div>
  );
}
