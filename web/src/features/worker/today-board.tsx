import { ChevronRight, ScanLine } from "lucide-react";
import Link from "next/link";
import { IconPin } from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SpeakButton } from "@/features/worker/speak-button";
import { spokenTask } from "@/i18n/spoken-task";
import { categoryImage, farmTimeLabel, isTaskDone } from "@/features/worker/format";
import type { Translator } from "@/i18n/get-dictionary";
import type { WorkerTask } from "@/types/domain";

export function arrangeDay(tasks: WorkerTask[]) {
  const open = tasks.filter((task) => !isTaskDone(task.status));
  const now = Date.now();
  const overdue = open.filter(
    (task) => task.status === "OVERDUE" || now > new Date(task.graceUntilAt).getTime(),
  );
  const dueNow = open.filter((task) => {
    const start = new Date(task.dueStartAt).getTime();
    const end = new Date(task.dueEndAt).getTime();
    return now >= start && now <= end && !overdue.includes(task);
  });
  const current = overdue[0] ?? dueNow[0] ?? open[0] ?? null;
  return {
    current,
    remaining: open.filter((task) => task.id !== current?.id),
    done: tasks.length - open.length,
    total: tasks.length,
    overdueIds: new Set(overdue.map((task) => task.id)),
  };
}

export function TodayBoard({
  tasks,
  greeting,
  dateLabel,
  name,
  t,
}: {
  tasks: WorkerTask[];
  greeting: string;
  dateLabel: string;
  name: string;
  t: Translator;
}) {
  const day = arrangeDay(tasks);
  const pct = day.total === 0 ? 0 : Math.round((day.done / day.total) * 100);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{dateLabel}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold leading-tight text-primary">
          {greeting}, {name}.
        </h1>
        <p className="mt-1 text-muted-foreground">{t("worker.today.sub")}</p>
      </div>

      <Link href="/employee/history" className="block">
      <Card className="gap-0 rounded-[1.4rem] px-4 py-3">
        <div className="flex items-center justify-between text-base font-semibold text-primary">
          <span>
            {day.done} / {day.total} {t("worker.today.tasksDone")}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </Card>
      </Link>

      <Link
        href="/employee/scan"
        className="flex items-center gap-3 rounded-[1.5rem] bg-accent px-3 py-2.5 text-left text-accent-foreground shadow-[0_16px_30px_-12px_hsl(46_70%_36%/0.8)]"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <ScanLine className="size-6" strokeWidth={2.25} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold leading-tight">{t("worker.today.scanCow")}</span>
          <span className="mt-0.5 block text-sm font-medium text-accent-foreground/75">{t("worker.scan.hint")}</span>
        </span>
        <ChevronRight className="size-5 shrink-0" />
      </Link>

      {day.current ? (
        <Card className="gap-0 overflow-hidden rounded-[1.6rem] py-0">
          <div className="relative h-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={categoryImage(day.current.categoryName)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-black/5" />
            <Badge className="absolute left-4 top-4 bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              {t("worker.today.current")}
            </Badge>
          </div>
          <div className="space-y-3 p-4">
            <h2 className="font-display text-3xl font-semibold text-primary">{day.current.name}</h2>
            <p className="flex flex-wrap gap-3 text-sm text-muted-foreground">
              {day.current.locationName ? (
                <span className="inline-flex items-center gap-1">
                  <IconPin className="size-4" /> {day.current.locationName}
                </span>
              ) : null}
              <span>{farmTimeLabel(day.current.dueStartAt)}</span>
              {day.overdueIds.has(day.current.id) ? (
                <span className="font-semibold text-destructive">{t("worker.task.late")}</span>
              ) : null}
            </p>
            <div className="flex items-center gap-2">
              <Button asChild size="lg" className="h-12 flex-1 md:h-12">
                <Link href={`/employee/task/${day.current.id}`}>{t("worker.task.markDone")}</Link>
              </Button>
              <SpeakButton label={t("worker.task.listen")} text={spokenTask(t, day.current)} />
            </div>
          </div>
        </Card>
      ) : (
        <Card className="rounded-[1.6rem] py-0">
          <CardContent className="px-4 py-8 text-center">
            <h2 className="font-display text-3xl text-primary">{t("worker.today.allDone")}</h2>
          </CardContent>
        </Card>
      )}

      {day.remaining.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-display text-2xl text-primary">{t("worker.today.remaining")}</h2>
          <p className="text-sm text-muted-foreground">{t("worker.today.remainingHint")}</p>
          <ul className="space-y-2">
            {day.remaining.map((task) => (
              <li key={task.id}>
                <Card className="flex-row items-center gap-2 p-3 shadow-none">
                  <Link href={`/employee/task/${task.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={categoryImage(task.categoryName)}
                      alt=""
                      className="size-12 shrink-0 rounded-xl object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-primary">{task.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {task.locationName ? `${task.locationName} · ` : ""}
                        {farmTimeLabel(task.dueStartAt)}
                        {day.overdueIds.has(task.id) ? ` · ${t("worker.task.late")}` : ""}
                      </span>
                    </span>
                  </Link>
                  <SpeakButton label={t("worker.task.listen")} text={spokenTask(t, task)} />
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="pb-2 text-center text-sm text-muted-foreground">{t("worker.today.thanks")}</p>
    </div>
  );
}
