"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconChevronRight, IconPin } from "@/components/icons";

import { categoryImage, farmTimeLabel, isTaskDone } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { FarmOpsTask } from "@/server/tasks/service";

type Filter = "upcoming" | "done" | "missed";

function groupTasks(tasks: FarmOpsTask[], now = Date.now()) {
  const done = tasks.filter((task) => isTaskDone(task.status));
  const missed = tasks.filter(
    (task) => !isTaskDone(task.status) && (task.status === "OVERDUE" || now > new Date(task.graceUntilAt).getTime()),
  );
  const upcoming = tasks.filter((task) => !done.includes(task) && !missed.includes(task));
  return { done, missed, upcoming };
}

export function OwnerBoard({ tasks }: { tasks: FarmOpsTask[] }) {
  const t = useT();
  const grouped = useMemo(() => groupTasks(tasks), [tasks]);
  const [filter, setFilter] = useState<Filter>(() => {
    const start = groupTasks(tasks);
    if (start.upcoming.length > 0) return "upcoming";
    if (start.missed.length > 0) return "missed";
    return "done";
  });
  const visible = grouped[filter];

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-[#214b3a]">{t("owner.tasks.title")}</h1>
      <div className="flex gap-2 overflow-x-auto">
        {(["upcoming", "done", "missed"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]"
                : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"
            }
          >
            {t(`owner.tasks.${key}`)} {grouped[key].length}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("owner.tasks.none")}</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((task) => (
            <li key={task.id}>
              <Link
                href={`/admin/board/${task.id}`}
                className="flex items-center gap-3 rounded-[1.3rem] border border-[#214b3a]/10 bg-[#fffdf7] p-3"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={categoryImage(task.categoryName)} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#214b3a]">{task.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-2 text-sm text-[#5c675c]">
                    <span className="inline-flex items-center gap-1">
                      <IconPin className="size-3.5" />
                      {task.assignees[0]?.displayName ?? t("owner.assign.anyWorker")}
                    </span>
                    <span>{farmTimeLabel(task.dueStartAt)}</span>
                  </span>
                </span>
                <IconChevronRight className="size-4 text-[#7c8775]" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
