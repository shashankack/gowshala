"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useLocale, useT } from "@/i18n/locale-provider";
import { addFarmDays, farmDateKey, weekdayOfFarmDate } from "@/lib/formatting/farm-time";
import { cn } from "@/lib/utils";

const INTL: Record<string, string> = { en: "en-IN", hi: "hi-IN", kn: "kn-IN", mwr: "hi-IN" };

export function DayCalendar({
  date,
  marked = [],
  preserve,
}: {
  date: string;
  marked?: string[];
  preserve?: Record<string, string | undefined>;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const today = farmDateKey();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(date.slice(0, 7));
  const intl = INTL[locale] ?? "en-IN";
  const marks = new Set(marked);

  function go(next: string) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(preserve ?? {})) {
      if (value && key !== "date") params.set(key, value);
    }
    if (next !== today) params.set("date", next);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
    setCursor(next.slice(0, 7));
    setOpen(false);
  }

  const label = new Intl.DateTimeFormat(intl, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));

  const [year, month] = cursor.split("-").map(Number);
  const monthLabel = new Intl.DateTimeFormat(intl, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year!, (month ?? 1) - 1, 1)));
  const firstWeekday = weekdayOfFarmDate(`${cursor}-01`);
  const daysInMonth = new Date(Date.UTC(year!, month ?? 1, 0)).getUTCDate();
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(intl, { weekday: "narrow", timeZone: "UTC" }).format(
      new Date(Date.UTC(2024, 0, 7 + index)),
    ),
  );

  return (
    <div className="rounded-[1.4rem] bg-card p-3 ring-1 ring-foreground/10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t("calendar.prevDay")}
          onClick={() => go(addFarmDays(date, -1))}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="min-w-0 flex-1 truncate text-center font-display text-lg font-semibold text-primary"
        >
          {label}
        </button>
        <button
          type="button"
          aria-label={t("calendar.nextDay")}
          onClick={() => go(addFarmDays(date, 1))}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary"
        >
          <ChevronRight className="size-5" />
        </button>
        {date !== today ? (
          <button
            type="button"
            onClick={() => go(today)}
            className="shrink-0 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
          >
            {t("calendar.today")}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="mt-3 border-t border-border/60 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label={t("calendar.prevMonth")}
              onClick={() => setCursor(shiftMonth(cursor, -1))}
              className="grid size-8 place-items-center rounded-full text-primary"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="text-sm font-semibold">{monthLabel}</p>
            <button
              type="button"
              aria-label={t("calendar.nextMonth")}
              onClick={() => setCursor(shiftMonth(cursor, 1))}
              className="grid size-8 place-items-center rounded-full text-primary"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[0.65rem] font-semibold text-muted-foreground">
            {weekdays.map((day, index) => (
              <span key={index}>{day}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }, (_, index) => (
              <span key={`blank-${index}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const key = `${cursor}-${String(index + 1).padStart(2, "0")}`;
              const selected = key === date;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => go(key)}
                  className={cn(
                    "relative grid h-9 place-items-center rounded-full text-sm tabular-nums",
                    selected ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-secondary",
                    key === today && !selected && "ring-1 ring-primary",
                  )}
                >
                  {index + 1}
                  {marks.has(key) ? (
                    <span
                      className={cn(
                        "absolute bottom-1 size-1 rounded-full",
                        selected ? "bg-primary-foreground" : "bg-accent",
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function shiftMonth(cursor: string, delta: number) {
  const [year, month] = cursor.split("-").map(Number);
  const next = new Date(Date.UTC(year!, (month ?? 1) - 1 + delta, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}
