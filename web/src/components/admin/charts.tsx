"use client";

import { useState } from "react";

import { useLocale } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

type Point = Record<string, string | number>;
type Format = "litre" | "rupee" | "percent";
type Tone = "primary" | "danger" | "accent";

const INTL: Record<string, string> = { en: "en-IN", hi: "hi-IN", kn: "kn-IN", mwr: "hi-IN" };
const TONE_COLOR: Record<Tone, string> = {
  primary: "hsl(var(--primary))",
  danger: "hsl(var(--destructive))",
  accent: "hsl(var(--accent))",
};

function dayKey(row: Point) {
  return String(row.dateKey ?? "");
}

function niceCeil(value: number) {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exp;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exp;
}

function formatValue(value: number, format: Format) {
  if (format === "percent") return `${Math.round(value)}%`;
  if (format === "rupee") return `₹${Math.round(value).toLocaleString("en-IN")}`;
  return `${value.toFixed(1)} L`;
}

function formatTick(value: number, format: Format) {
  if (format === "percent") return `${Math.round(value)}%`;
  if (format === "rupee") {
    if (value >= 1000) {
      const thousands = value / 1000;
      return `₹${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
    }
    return `₹${Math.round(value)}`;
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function shortDate(dateKey: string, locale: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  return new Intl.DateTimeFormat(INTL[locale] ?? "en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${dateKey}T00:00:00Z`));
}

function labelIndexes(count: number) {
  const target = count <= 8 ? count : count <= 16 ? 8 : 6;
  const step = Math.max(1, Math.round((count - 1) / Math.max(target - 1, 1)));
  const marks = new Set<number>();
  for (let index = 0; index < count; index += step) marks.add(index);
  marks.add(count - 1);
  return marks;
}

export function ColumnChart({
  rows,
  valueKey,
  format,
  highlight,
}: {
  rows: Point[];
  valueKey: string;
  format: Format;
  highlight?: string;
}) {
  const { locale } = useLocale();
  const values = rows.map((row) => Number(row[valueKey] ?? 0));
  const ceiling = format === "percent" ? 100 : niceCeil(Math.max(...values, 0));
  const ticks = [ceiling, ceiling / 2, 0];
  const marks = labelIndexes(rows.length);
  const fallback = rows.findIndex((row) => dayKey(row) === highlight);
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? (fallback >= 0 ? fallback : rows.length - 1);
  const activeRow = rows[active];
  const activeValue = values[active] ?? 0;

  if (rows.length === 0) return null;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted-foreground">{activeRow ? shortDate(dayKey(activeRow), locale) : ""}</p>
        <p className="font-display text-2xl font-semibold tabular-nums">{formatValue(activeValue, format)}</p>
      </div>
      <div className="flex gap-2">
        <div className="flex h-40 w-10 shrink-0 flex-col justify-between text-right text-[10px] tabular-nums text-muted-foreground">
          {ticks.map((tick) => (
            <span key={tick}>{formatTick(tick, format)}</span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {ticks.map((tick) => (
              <span key={tick} className="border-t border-border/70" />
            ))}
          </div>
          <div className="absolute inset-0 flex items-end">
            {rows.map((row, index) => {
              const value = values[index] ?? 0;
              const height = ceiling > 0 ? (value / ceiling) * 100 : 0;
              const selected = dayKey(row) === highlight;
              const on = index === active;
              return (
                <button
                  key={dayKey(row) || index}
                  type="button"
                  className="group relative h-full min-w-0 flex-1"
                  onPointerEnter={() => setHover(index)}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse") setHover(null);
                  }}
                  onFocus={() => setHover(index)}
                  onBlur={() => setHover(null)}
                  aria-label={`${shortDate(dayKey(row), locale)} ${formatValue(value, format)}`}
                >
                  {selected ? <span className="absolute inset-x-1 bottom-0 h-1 rounded-full bg-accent" /> : null}
                  <span
                    className={cn(
                      "absolute inset-x-0.5 bottom-0 rounded-t-md transition-colors",
                      selected ? "bg-accent" : on ? "bg-primary" : "bg-primary/55 group-hover:bg-primary",
                    )}
                    style={{ height: `${Math.max(value > 0 ? 3 : 0, height)}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex pl-12 text-[10px] text-muted-foreground">
        {rows.map((row, index) => (
          <span key={dayKey(row) || index} className="min-w-0 flex-1 text-center tabular-nums">
            {marks.has(index) ? dayKey(row).slice(8) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CategoryBars({ rows }: { rows: { name: string; total: number }[] }) {
  const max = Math.max(...rows.map((row) => row.total), 1);
  const sum = rows.reduce((total, row) => total + row.total, 0) || 1;
  if (rows.length === 0) return null;
  return (
    <ul className="space-y-3.5">
      {rows.map((row) => {
        const share = Math.round((row.total / sum) * 100);
        return (
          <li key={row.name}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium">{row.name}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                ₹{Math.round(row.total).toLocaleString("en-IN")}
                <span className="ml-2 text-xs">{share}%</span>
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.max(4, (row.total / max) * 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function StatusDonut({
  slices,
}: {
  slices: { label: string; value: number; tone: Tone }[];
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const lead = slices.reduce((best, slice) => (slice.value > best.value ? slice : best), slices[0]);
  const leadShare = total > 0 && lead ? Math.round((lead.value / total) * 100) : 0;
  const active = slices.filter((slice) => slice.value > 0);
  const gap = active.length > 1 ? 1.6 : 0;
  const usable = 100 - gap * active.length;
  let cursor = 0;
  const stops: string[] = [];
  for (const slice of slices) {
    if (slice.value <= 0 || total <= 0) continue;
    const size = (slice.value / total) * usable;
    const color = TONE_COLOR[slice.tone];
    stops.push(`${color} ${cursor}% ${cursor + size}%`);
    cursor += size;
    if (gap > 0) {
      stops.push(`transparent ${cursor}% ${cursor + gap}%`);
      cursor += gap;
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative size-36 shrink-0">
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: stops.length > 0 ? `conic-gradient(${stops.join(",")})` : "hsl(var(--secondary))" }}
        />
        <div className="absolute inset-[1.15rem] rounded-full bg-card" />
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-2xl font-semibold tabular-nums leading-none">{leadShare}%</p>
            {lead ? <p className="mt-1 max-w-16 truncate text-[10px] text-muted-foreground">{lead.label}</p> : null}
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2.5 text-sm">
        {slices.map((slice) => {
          const share = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <li key={slice.label} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: TONE_COLOR[slice.tone] }} />
                <span className="truncate">{slice.label}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {slice.value}
                <span className="ml-1.5 text-xs font-medium text-muted-foreground">{share}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
