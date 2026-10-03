"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  const t = useT();
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-lg font-bold text-primary-foreground sm:size-10 sm:text-xl">
        G
      </span>
      <div className="min-w-0 leading-tight">
        <p className="brand-mark font-display text-[0.95rem] font-bold tracking-[0.08em] sm:text-base">
          {t("common.brand")}
        </p>
        <p className="text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {t("common.tagline")}
        </p>
      </div>
    </div>
  );
}

export function AppTopBar({
  href = "/",
  trailing,
  className,
}: {
  href?: string;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex items-center justify-between gap-3 border-b border-border/70 pb-4",
        className,
      )}
    >
      <Link href={href} className="min-w-0">
        <BrandMark />
      </Link>
      <div className="flex shrink-0 items-center gap-2">
        {trailing}
        <LocaleSwitcher size="sm" />
        <ThemeToggle size="sm" />
      </div>
    </header>
  );
}
