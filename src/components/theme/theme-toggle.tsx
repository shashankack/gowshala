"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/components/theme/theme-provider";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  size = "default",
}: {
  className?: string;
  size?: "default" | "sm" | "icon" | "nav";
}) {
  const t = useT();
  const { theme, toggleTheme } = useTheme();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? t("theme.light") : t("theme.dark");

  if (size === "nav") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? t("theme.ariaSwitchToLight") : t("theme.ariaSwitchToDark")}
        className={cn(
          "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-muted-foreground transition-colors",
          className,
        )}
      >
        <span className="flex size-9 items-center justify-center rounded-xl">
          {ready ? <Icon className="size-[1.15rem]" /> : <span className="size-[1.15rem]" />}
        </span>
        <span className="truncate text-[10px] font-semibold tracking-wide">
          {ready ? label : t("common.theme")}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t("theme.ariaSwitchToLight") : t("theme.ariaSwitchToDark")}
      title={isDark ? t("theme.titleLightMode") : t("theme.titleDarkMode")}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-foreground",
        size === "default" && "px-3.5 py-2 text-sm",
        size === "sm" && "px-2.5 py-1.5 text-xs",
        size === "icon" && "size-9",
        className,
      )}
    >
      {ready ? <Icon className="size-4" /> : <span className="size-4" />}
      {size !== "icon" ? <span>{ready ? label : t("common.theme")}</span> : null}
    </button>
  );
}
