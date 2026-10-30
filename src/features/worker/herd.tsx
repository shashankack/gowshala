"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconChevronRight, IconScan, IconSearch } from "@/components/icons";

import { CowFace } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import type { HerdKind } from "@/lib/constants/worker";
import type { HerdCow } from "@/server/worker/service";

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
      <h1 className="font-display text-4xl font-semibold text-[#214b3a]">{title ?? t("worker.cow.list")}</h1>
      {showScan ? (
        <Link
          href="/employee/scan"
          className="flex items-center justify-between rounded-full bg-[#214b3a] px-4 py-3 font-semibold text-[#fffdf7]"
        >
          <span className="inline-flex items-center gap-2">
            <IconScan className="size-5" /> {t("worker.today.scanCow")}
          </span>
          <IconChevronRight className="size-5" />
        </Link>
      ) : null}
      <label className="flex items-center gap-2 rounded-full bg-[#fffdf7] px-4 py-3 text-[#5c675c]">
        <IconSearch className="size-4" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("worker.cow.search")}
          className="w-full bg-transparent text-sm text-[#214b3a] outline-none"
        />
      </label>
      <div className="flex gap-2 overflow-x-auto">
        {(["all", "milking", "dry", "calf", "bull"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setKind(key)}
            className={
              kind === key
                ? "rounded-full bg-[#214b3a] px-3 py-1.5 text-xs font-semibold text-[#fffdf7]"
                : "rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#214b3a]"
            }
          >
            {key === "all" ? t("worker.cow.all") : t(`worker.cow.${key}`)}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-3">
        {visible.map((cow) => (
          <li key={cow.id}>
            <Link href={`${hrefBase}/${cow.id}`} className="block rounded-[1.4rem] bg-[#fffdf7] px-3 py-4 text-center shadow-sm">
              <CowFace name={cow.name} className="mx-auto size-16" />
              <p className="mt-2 font-semibold text-[#214b3a]">{cow.name}</p>
              <p className="text-xs text-[#7c8775]">
                {cow.tag ?? cow.internalCode}
                {cow.shed ? ` · ${cow.shed}` : ""}
              </p>
              <span className="mt-2 inline-flex rounded-full bg-[#f3eee4] px-2 py-0.5 text-[11px] font-semibold text-[#5c675c]">
                {t(`worker.cow.${cow.kind}`)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
