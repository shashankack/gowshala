"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconChevronRight, IconScan, IconSearch } from "@/components/icons";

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
        <Button asChild size="lg" className="h-12 w-full justify-between md:h-12">
          <Link href="/employee/scan">
            <span className="inline-flex items-center gap-2">
              <IconScan className="size-5" /> {t("worker.today.scanCow")}
            </span>
            <IconChevronRight className="size-5" />
          </Link>
        </Button>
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
