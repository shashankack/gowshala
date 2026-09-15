"use client";

import { useTransition } from "react";

import { setLocaleAction } from "@/i18n/actions";
import { locales, type Locale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({
  className,
  size = "default",
}: {
  className?: string;
  size?: "default" | "sm";
}) {
  const { locale } = useLocale();
  const t = useT();
  const [pending, startTransition] = useTransition();

  return (
    <label
      className={cn(
        "inline-flex items-center gap-2 rounded-full font-semibold text-muted-foreground",
        size === "default" && "px-3 py-1.5 text-sm",
        size === "sm" && "px-2.5 py-1 text-xs",
        className,
      )}
    >
      <span className="sr-only">{t("common.language")}</span>
      <select
        aria-label={t("common.language")}
        className="cursor-pointer bg-transparent text-foreground outline-none disabled:opacity-60"
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value as Locale;
          startTransition(() => {
            void setLocaleAction(next);
          });
        }}
      >
        {locales.map((code) => (
          <option key={code} value={code}>
            {t(`locale.${code}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
