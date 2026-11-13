"use client";

import { ChevronRight, ScanLine } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { IconSearch } from "@/components/icons";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CowFace } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import type { HerdKind } from "@/lib/constants/worker";
import type { HerdCow } from "@/types/domain";

export function HerdGrid({
  cows,
  title,
  hrefBase = "/employee/cows",
  showScan = true,
}: {
  cows: HerdCow[];
  title?: string;
  hrefBase?: string;
  showScan?: boolean;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<HerdKind | "all">("all");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return cows.filter((cow) => {
      if (kind !== "all" && cow.kind !== kind) return false;
      if (!needle) return true;
      return (
        cow.name.toLowerCase().includes(needle) ||
        cow.tag?.toLowerCase().includes(needle) ||
        cow.internalCode.toLowerCase().includes(needle)
      );
    });
  }, [cows, kind, query]);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-semibold text-primary">{title ?? t("worker.cow.list")}</h1>
      {showScan ? (
        <Link
          href="/employee/scan"
          className="flex items-center gap-3 rounded-[1.5rem] bg-accent px-3 py-2.5 text-accent-foreground shadow-[0_16px_30px_-12px_hsl(46_70%_36%/0.8)]"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <ScanLine className="size-6" strokeWidth={2.25} />
          </span>
          <span className="min-w-0 flex-1 text-left text-base font-bold leading-tight">{t("worker.today.scanCow")}</span>
          <ChevronRight className="size-5 shrink-0" />
        </Link>
      ) : null}
      <div className="relative">
        <IconSearch className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label={t("worker.cow.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("worker.cow.search")}
          className="rounded-full pl-10 text-sm text-primary"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {(["all", "milking", "dry", "calf", "bull"] as const).map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={kind === key ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setKind(key)}
          >
            {key === "all" ? t("worker.cow.all") : t(`worker.cow.${key}`)}
          </Button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-3">
        {visible.map((cow) => (
          <li key={cow.id}>
            <Link href={`${hrefBase}/${cow.id}`} className="block">
              <Card className="gap-0 rounded-[1.4rem] px-3 py-4 text-center">
                <CowFace name={cow.name} className="mx-auto size-16" />
                <p className="mt-2 font-semibold text-primary">{cow.name}</p>
                <p className="text-xs text-muted-foreground">
                  {cow.tag ?? cow.internalCode}
                  {cow.shed ? ` · ${cow.shed}` : ""}
                </p>
                <Badge variant="secondary" className="mx-auto mt-2 text-[11px] text-muted-foreground">
                  {t(`worker.cow.${cow.kind}`)}
                </Badge>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
