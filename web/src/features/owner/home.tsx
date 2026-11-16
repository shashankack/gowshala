"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  IconAlert,
  IconCalendar,
  IconCamera,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconLeaf,
  IconMilk,
  IconPackage,
  IconPeople,
  IconPlay,
  IconRupee,
  IconTrend,
} from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { categoryImage, farmTimeLabel } from "@/features/worker/format";
import { useT } from "@/i18n/locale-provider";
import { rupees } from "@/lib/formatting/money";
import type { OwnerDashboard } from "@/types/domain";

export function OwnerHome({ data }: { data: OwnerDashboard }) {
  const t = useT();
  const [attnOpen, setAttnOpen] = useState(false);
  const pct = data.total === 0 ? 0 : Math.round((data.done / data.total) * 100);
  const name = greetingName(data.displayName, data.farmName);
  const greeting =
    data.greetingKey === "worker.today.afternoon"
      ? t("owner.home.afternoon")
      : data.greetingKey === "worker.today.evening"
        ? t("owner.home.evening")
        : t("owner.home.morning");
  const storyAreas = groupStories(data.stories);
  const recapSeconds = data.stories.reduce((sum, story) => sum + (story.durationSeconds ?? 4), 0);
  const lowFodder = [...data.fodder].sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const attention = data.attention.length;

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{data.dateLabel}</div>
        <h1 className="mt-1 font-display text-[2rem] font-medium leading-tight text-primary">
          {greeting}, {name}.
        </h1>
        <p className="mt-1.5 text-muted-foreground">{t("owner.home.subtitle")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatChip
          href="/admin/board"
          value={`${data.done}/${data.total}`}
          label={t("owner.stat.tasksDone")}
          icon={<IconCheck className="size-5" />}
        />
        <StatChip
          href="/admin/activity"
          value={String(data.workersAssigned)}
          label={t("owner.stat.workers")}
          icon={<IconPeople className="size-5" />}
        />
        <StatChip
          href="/admin/problems"
          value={String(attention)}
          label={t("owner.stat.attention")}
          icon={<IconAlert className="size-5" />}
          tone="warn"
        />
        <StatChip
          href="/admin/stories"
          value={String(data.photosToday)}
          label={t("owner.stat.photos")}
          icon={<IconCamera className="size-5" />}
        />
      </div>

      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-primary">{t("owner.stories.title")}</h2>
            <p className="-mt-0.5 mb-3 text-sm text-muted-foreground">{t("owner.stories.subtitle")}</p>
          </div>
          <Link href="/admin/stories" className="shrink-0 text-sm font-semibold text-primary">
            {t("owner.common.viewAll")}
          </Link>
        </div>
        {storyAreas.length === 0 ? (
          <p className="py-3 text-center text-sm text-muted-foreground">{t("owner.activity.empty")}</p>
        ) : (
          <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1">
            {storyAreas.map((area) => (
              <Link
                key={area.name}
                href={`/admin/stories?play=story&area=${encodeURIComponent(area.name)}`}
                className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
              >
                <span className="rounded-full bg-gradient-to-tr from-accent via-primary/60 to-primary p-[2.5px]">
                  <span className="block rounded-full bg-card p-[2px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={area.cover} alt="" className="h-16 w-16 rounded-full object-cover" />
                  </span>
                </span>
                <span className="w-full truncate text-center text-xs font-medium text-primary">{area.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  {area.count} {t("owner.stories.updates")}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {data.stories.length > 0 ? (
        <Link href="/admin/stories?play=recap" className="relative block h-52 w-full overflow-hidden rounded-[1.25rem] text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/feeding.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/20" />
          <div className="absolute inset-0 flex flex-col justify-end p-5 text-white">
            <div className="text-[11px] uppercase tracking-[0.18em] text-white/80">{t("owner.recap.eyebrow")}</div>
            <div className="mt-1 font-display text-2xl font-semibold">{t("owner.recap.title")}</div>
            <div className="text-sm text-white/85">{t("owner.recap.subtitle")}</div>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                <IconPlay className="size-5" />
              </span>
              <span className="text-sm font-medium">
                {data.stories.length} {t("owner.recap.moments")} · {recapSeconds} {t("owner.recap.seconds")}
              </span>
            </div>
          </div>
        </Link>
      ) : null}

      <Link href="/admin/board" className="block w-full text-left">
      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-primary">{t("owner.progress.title")}</h2>
          <Badge
            className={
              data.overdue > 0
                ? "bg-accent/20 px-2.5 py-1 font-semibold text-accent-foreground dark:text-accent"
                : "bg-primary/15 px-2.5 py-1 font-semibold text-primary"
            }
          >
            <IconCheck className="size-3.5" />
            {data.overdue > 0 ? t("owner.attention.overdue") : t("owner.progress.onTrack")}
          </Badge>
        </div>
        <div className="mt-3 flex items-end gap-3">
          <div className="font-display text-5xl font-semibold leading-none text-primary">{pct}%</div>
          <div className="pb-1 text-sm text-muted-foreground">
            {data.done} {t("owner.progress.of")} {data.total} {t("owner.progress.tasksCompleted")}
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 flex gap-5 text-sm">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" /> {t("owner.progress.done")} {data.done}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /> {t("owner.progress.pending")} {data.pending}
          </span>
        </div>
      </Card>
      </Link>

      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-primary">{t("owner.activity.title")}</h2>
          <Link href="/admin/activity" className="text-sm font-semibold text-primary">
            {t("owner.activity.viewTasks")}
          </Link>
        </div>
        {data.activity.length === 0 ? (
          <p className="py-3 text-center text-sm text-muted-foreground">{t("owner.activity.empty")}</p>
        ) : (
          <div className="-my-2 divide-y divide-border/70">
            {data.activity.slice(0, 4).map((item) => (
              <Link key={item.id} href={item.href} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">{farmTimeLabel(item.at)}</span>
                  <span className="block truncate font-semibold text-primary">{activityTitle(item, t)}</span>
                  <span className="block truncate text-sm text-muted-foreground">{item.subtitle}</span>
                </span>
                <IconChevronRight className="size-5 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card className="gap-0 rounded-[1.25rem] py-0 shadow-none">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setAttnOpen((open) => !open)}
          className="h-auto w-full justify-between whitespace-normal rounded-[1.25rem] px-4 py-4 text-left font-normal"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-primary">{t("owner.attention.title")}</h2>
            {attention > 0 ? (
              <Badge variant="secondary" className="bg-destructive/10 px-2.5 py-0.5 text-sm font-semibold text-destructive">
                {attention}
              </Badge>
            ) : null}
          </div>
          <IconChevronDown className={`size-5 text-muted-foreground transition-transform ${attnOpen ? "rotate-180" : ""}`} />
        </Button>
        {attnOpen ? (
          <div className="space-y-2.5 px-4 pb-4">
            {data.attention.length === 0 ? (
              <p className="py-2 text-center text-sm text-muted-foreground">{t("owner.attention.none")}</p>
            ) : (
              data.attention.map((item) => {
                const isProblem = item.href.startsWith("/admin/problems");
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 ${
                      isProblem
                        ? "border-border bg-secondary"
                        : "border-accent/40 bg-accent/20"
                    }`}
                  >
                    <span
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${
                        isProblem ? "bg-card text-destructive" : "bg-card text-accent-foreground dark:text-accent"
                      }`}
                    >
                      {isProblem ? <IconAlert className="size-5" /> : <IconClock className="size-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-primary">{attentionTitle(item.title, t)}</span>
                      <span className={`block truncate text-sm ${isProblem ? "text-muted-foreground" : "text-accent-foreground dark:text-accent"}`}>
                        {isProblem ? item.subtitle : `${t("owner.attention.overdue")} · ${item.subtitle}`}
                      </span>
                    </span>
                    <IconChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </Link>
                );
              })
            )}
          </div>
        ) : null}
      </Card>

      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-primary">{t("owner.numbers.title")}</h2>
          <Link href="/admin/numbers" className="text-sm font-semibold text-primary">
            {t("owner.home.details")}
          </Link>
        </div>
        <div className="-my-1 divide-y divide-border/70">
          <NumberRow icon={<IconMilk className="size-4" />} label={t("owner.numbers.milk")} value={`${data.litres.toFixed(1)} L`} />
          <NumberRow icon={<IconRupee className="size-4" />} label={t("owner.numbers.income")} value={rupees(data.income)} />
          <NumberRow icon={<IconPackage className="size-4" />} label={t("owner.numbers.expenses")} value={`− ${rupees(data.expenses)}`} />
          <NumberRow icon={<IconTrend className="size-4" />} label={t("owner.numbers.balance")} value={rupees(data.balance)} strong />
        </div>
      </Card>

      <Link href="/admin/ledger" className="block w-full text-left">
      <Card className="flex-row items-center gap-3 rounded-[1.25rem] p-4 shadow-none">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
          <IconRupee className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-primary">{t("owner.ledger.cta")}</span>
          <span className="block truncate text-sm text-muted-foreground">{t("owner.ledger.ctaSub")}</span>
        </span>
        {data.ledgerOutstanding > 0 ? (
          <span className="shrink-0 text-right">
            <span className="block font-semibold text-destructive">{rupees(data.ledgerOutstanding)}</span>
            <span className="block text-[11px] text-muted-foreground">{t("owner.ledger.outstanding")}</span>
          </span>
        ) : null}
        <IconChevronRight className="size-5 shrink-0 text-muted-foreground" />
      </Card>
      </Link>

      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-primary">{t("owner.cattle.title")}</h2>
          <Link href="/admin/herd" className="text-sm font-semibold text-primary">
            {t("owner.cattle.view")}
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
          <Count value={data.herd.total} label={t("owner.cattle.total")} />
          <Count value={data.herd.milking} label={t("owner.cattle.milking")} />
          <Count value={data.herd.calves} label={t("owner.cattle.calves")} />
          <Count value={data.medicalCare} label={t("owner.cattle.medical")} warn={data.medicalCare > 0} />
        </div>
      </Card>

      <Link
        href="/admin/assign"
        className="flex w-full items-center gap-3 rounded-[1.25rem] bg-primary p-4 text-left text-primary-foreground"
      >
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15">
          <IconCalendar className="size-5" />
        </span>
        <span className="flex-1">
          <span className="block font-semibold">{t("owner.assign.cta")}</span>
          <span className="block text-sm text-primary-foreground/75">{t("owner.assign.ctaSub")}</span>
        </span>
        <IconChevronRight className="size-5 text-primary-foreground/70" />
      </Link>

      <Card className="gap-0 rounded-[1.25rem] p-4 shadow-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-primary">{t("owner.fodder.title")}</h2>
          <Link href="/admin/fodder" className="text-sm font-semibold text-primary">
            {t("owner.fodder.viewStock")}
          </Link>
        </div>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">{t("owner.fodder.subtitle")}</p>
        {lowFodder ? (
          <div
            className={`flex items-center gap-3 rounded-2xl border p-3 ${
              lowFodder.daysLeft <= 3 ? "border-accent/40 bg-accent/20" : "border-border bg-secondary"
            }`}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-card text-primary">
              <IconLeaf className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-primary">{lowFodder.name}</div>
              <div className={`text-sm ${lowFodder.daysLeft <= 3 ? "text-accent-foreground dark:text-accent" : "text-muted-foreground"}`}>
                {lowFodder.daysLeft <= 3 ? t("owner.fodder.low") : t("owner.fodder.inStock")} · {lowFodder.daysLeft}{" "}
                {t("owner.fodder.days")}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("owner.activity.empty")}</p>
        )}
        <Button asChild variant="secondary" className="mt-3 h-12 w-full rounded-2xl">
          <Link href="/admin/fodder">{t("owner.fodder.manage")}</Link>
        </Button>
      </Card>

      <p className="pt-2 text-center font-display text-lg text-muted-foreground">{t("common.tagline")}</p>
    </div>
  );
}

function greetingName(displayName: string, farmName: string) {
  const first = displayName.trim().split(/\s+/)[0] ?? "";
  if (!first || /^(farm|admin|owner|supervisor|user)$/i.test(first)) return farmName;
  return first;
}

function StatChip({
  href,
  value,
  label,
  icon,
  tone,
}: {
  href: string;
  value: string;
  label: string;
  icon: ReactNode;
  tone?: "warn";
}) {
  return (
    <Link href={href} className="block text-left">
      <Card
        className={`gap-0 rounded-2xl p-3.5 shadow-none ${tone === "warn" ? "border-accent/40 bg-accent/20" : ""}`}
      >
        <span className={tone === "warn" ? "text-accent-foreground dark:text-accent" : "text-muted-foreground"}>{icon}</span>
        <div className="mt-2 font-display text-2xl font-semibold text-primary">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </Card>
    </Link>
  );
}

function NumberRow({
  icon,
  label,
  value,
  strong,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-muted-foreground">{icon}</span>
      <span className="flex-1 text-muted-foreground">{label}</span>
      <span className={strong ? "font-display text-xl font-semibold text-primary" : "font-semibold text-primary"}>
        {value}
      </span>
    </div>
  );
}

function Count({ value, label, warn }: { value: number; label: string; warn?: boolean }) {
  return (
    <div>
      <div className={`font-display text-3xl font-semibold ${warn ? "text-accent-foreground dark:text-accent" : "text-primary"}`}>{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

function groupStories(stories: OwnerDashboard["stories"]) {
  const map = new Map<string, { name: string; count: number; cover: string }>();
  for (const story of stories) {
    const current = map.get(story.categoryName);
    if (current) current.count += 1;
    else {
      map.set(story.categoryName, {
        name: story.categoryName,
        count: 1,
        cover: categoryImage(story.categoryName),
      });
    }
  }
  return [...map.values()];
}

function activityTitle(item: OwnerDashboard["activity"][number], t: (key: string) => string) {
  if (item.kind === "problem") return t("owner.activity.problem");
  if (item.kind === "milk") return `${t("owner.numbers.milk")} ${item.title}`;
  return item.title;
}

function attentionTitle(value: string, t: (key: string) => string) {
  const key = `worker.ptype.${value}`;
  const translated = t(key);
  return translated === key ? value : translated;
}
