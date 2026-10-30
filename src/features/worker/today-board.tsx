import Link from "next/link";
import { MapPin, ScanLine } from "lucide-react";

import { SpeakButton } from "@/features/worker/speak-button";
import { categoryImage, farmTimeLabel, isTaskDone } from "@/features/worker/format";
import type { Translator } from "@/i18n/get-dictionary";
import type { WorkerTask } from "@/server/worker/service";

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
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#7c8775]">{dateLabel}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold leading-tight text-[#214b3a]">
          {greeting}, {name}.
        </h1>
        <p className="mt-1 text-[#5c675c]">{t("worker.today.sub")}</p>
      </div>

      <Link
        href="/employee/history"
        className="block rounded-[1.4rem] border border-[#214b3a]/10 bg-[#fffdf7] px-4 py-3 shadow-sm"
      >
        <div className="flex items-center justify-between text-base font-semibold text-[#214b3a]">
          <span>
            {day.done} / {day.total} {t("worker.today.tasksDone")}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7e1d6]">
          <div className="h-full rounded-full bg-[#214b3a]" style={{ width: `${pct}%` }} />
        </div>
      </Link>

      <Link
        href="/employee/scan"
        className="flex items-center gap-3 rounded-[1.4rem] border border-dashed border-[#214b3a]/25 bg-[#e7f0ea] px-4 py-3 text-left"
      >
        <span className="grid size-11 place-items-center rounded-2xl bg-[#214b3a] text-[#fffdf7]">
          <ScanLine className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-[#214b3a]">{t("worker.today.scanCow")}</span>
          <span className="block text-sm text-[#5c675c]">{t("worker.scan.hint")}</span>
        </span>
        <span aria-hidden>›</span>
      </Link>

      {day.current ? (
        <article className="overflow-hidden rounded-[1.6rem] border border-[#214b3a]/10 bg-[#fffdf7] shadow-sm">
          <div className="relative h-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={categoryImage(day.current.categoryName)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-black/5" />
            <span className="absolute left-4 top-4 rounded-full bg-[#c46a45] px-3 py-1 text-xs font-bold text-white">
              {t("worker.today.current")}
            </span>
          </div>
          <div className="space-y-3 p-4">
            <h2 className="font-display text-3xl font-semibold text-[#214b3a]">{day.current.name}</h2>
            <p className="flex flex-wrap gap-3 text-sm text-[#5c675c]">
              {day.current.locationName ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" /> {day.current.locationName}
                </span>
              ) : null}
              <span>{farmTimeLabel(day.current.dueStartAt)}</span>
              {day.overdueIds.has(day.current.id) ? (
                <span className="font-semibold text-[#a33b24]">{t("worker.task.late")}</span>
              ) : null}
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={`/employee/task/${day.current.id}`}
                className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-[#214b3a] text-base font-semibold text-[#fffdf7]"
              >
                {t("worker.task.markDone")}
              </Link>
              <SpeakButton
                label={t("worker.task.listen")}
                text={`${day.current.name}. ${day.current.locationName ?? ""}. ${day.current.instructions ?? ""}`}
              />
            </div>
          </div>
        </article>
      ) : (
        <div className="rounded-[1.6rem] bg-[#fffdf7] px-4 py-8 text-center">
          <h2 className="font-display text-3xl text-[#214b3a]">{t("worker.today.allDone")}</h2>
        </div>
      )}

      {day.remaining.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-display text-2xl text-[#214b3a]">{t("worker.today.remaining")}</h2>
          <p className="text-sm text-[#5c675c]">{t("worker.today.remainingHint")}</p>
          <ul className="space-y-2">
            {day.remaining.map((task) => (
              <li key={task.id}>
                <div className="flex items-center gap-2 rounded-2xl border border-[#214b3a]/10 bg-[#fffdf7] p-3">
                  <Link href={`/employee/task/${task.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={categoryImage(task.categoryName)}
                      alt=""
                      className="size-12 shrink-0 rounded-xl object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-[#214b3a]">{task.name}</span>
                      <span className="block text-sm text-[#5c675c]">
                        {task.locationName ? `${task.locationName} · ` : ""}
                        {farmTimeLabel(task.dueStartAt)}
                        {day.overdueIds.has(task.id) ? ` · ${t("worker.task.late")}` : ""}
                      </span>
                    </span>
                  </Link>
                  <SpeakButton
                    label={t("worker.task.listen")}
                    text={`${task.name}. ${task.instructions ?? ""}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="pb-2 text-center text-sm text-[#7c8775]">{t("worker.today.thanks")}</p>
    </div>
  );
}
