"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCheck, IconChevronRight, IconPin } from "@/components/icons";

import { categoryImage, farmTimeLabel } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { ScheduleBucket } from "@/lib/constants/worker";
import type { WorkerCatalogItem } from "@/server/worker/service";

const BUCKETS: ScheduleBucket[] = ["daily", "weekly", "monthly", "event"];

export function TaskSchedule({ items }: { items: WorkerCatalogItem[] }) {
  const t = useT();
  const [bucket, setBucket] = useState<ScheduleBucket>("daily");
  const visible = items.filter((item) => item.bucket === bucket);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-[#214b3a]">{t("worker.tasks.schedule")}</h1>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {BUCKETS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setBucket(key)}
            className={
              bucket === key
                ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]"
                : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"
            }
          >
            {t(`worker.freq.${key}`)}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="rounded-2xl bg-[#fffdf7] px-4 py-6 text-sm text-[#5c675c]">{t("worker.tasks.empty")}</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => {
            const body = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={categoryImage(item.categoryName)}
                  alt=""
                  className="size-16 shrink-0 rounded-2xl object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#214b3a]">{item.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-2 text-sm text-[#5c675c]">
                    {item.locationName ? (
                      <span className="inline-flex items-center gap-1">
                        <IconPin className="size-3.5" /> {item.locationName}
                      </span>
                    ) : null}
                    {item.timeLabel ? <span>{farmTimeLabel(item.timeLabel)}</span> : null}
                  </span>
                </span>
                {item.done ? (
                  <span className="grid size-8 place-items-center rounded-full bg-[#e7f0ea] text-[#214b3a]">
                    <IconCheck className="size-4" />
                  </span>
                ) : (
                  <IconChevronRight className="size-4 text-[#7c8775]" />
                )}
              </>
            );
            return (
              <li key={item.templateId}>
                {item.taskId ? (
                  <Link href={`/employee/task/${item.taskId}`} className="flex items-center gap-3 rounded-[1.3rem] border border-[#214b3a]/10 bg-[#fffdf7] p-3">
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 rounded-[1.3rem] border border-[#214b3a]/10 bg-[#fffdf7] p-3 opacity-80">
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
