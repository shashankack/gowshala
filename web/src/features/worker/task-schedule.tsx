"use client";

import Link from "next/link";
import { useState } from "react";
import { IconCheck, IconChevronRight, IconPin } from "@/components/icons";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { categoryImage, farmTimeLabel } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import type { ScheduleBucket } from "@/lib/constants/worker";
import type { WorkerCatalogItem } from "@/types/domain";

const BUCKETS: ScheduleBucket[] = ["daily", "weekly", "monthly", "event"];

export function TaskSchedule({ items }: { items: WorkerCatalogItem[] }) {
  const t = useT();
  const [bucket, setBucket] = useState<ScheduleBucket>("daily");
  const visible = items.filter((item) => item.bucket === bucket);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-primary">{t("worker.tasks.schedule")}</h1>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {BUCKETS.map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={bucket === key ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setBucket(key)}
          >
            {t(`worker.freq.${key}`)}
          </Button>
        ))}
      </div>
      {visible.length === 0 ? (
        <Card className="py-0">
          <CardContent className="px-4 py-6 text-sm text-muted-foreground">{t("worker.tasks.empty")}</CardContent>
        </Card>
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
                  <span className="block font-semibold text-primary">{item.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-2 text-sm text-muted-foreground">
                    {item.locationName ? (
                      <span className="inline-flex items-center gap-1">
                        <IconPin className="size-3.5" /> {item.locationName}
                      </span>
                    ) : null}
                    {item.timeLabel ? <span>{farmTimeLabel(item.timeLabel)}</span> : null}
                  </span>
                </span>
                {item.done ? (
                  <span className="grid size-8 place-items-center rounded-full bg-secondary text-primary">
                    <IconCheck className="size-4" />
                  </span>
                ) : (
                  <IconChevronRight className="size-4 text-muted-foreground" />
                )}
              </>
            );
            return (
              <li key={item.templateId}>
                {item.taskId ? (
                  <Link href={`/employee/task/${item.taskId}`} className="block">
                    <Card className="flex-row items-center gap-3 rounded-[1.3rem] p-3 shadow-none">{body}</Card>
                  </Link>
                ) : (
                  <Card className="flex-row items-center gap-3 rounded-[1.3rem] p-3 opacity-80 shadow-none">
                    {body}
                  </Card>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
