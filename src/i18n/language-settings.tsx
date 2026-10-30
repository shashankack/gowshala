"use client";

import { Check } from "lucide-react";

import { setLocaleAction } from "@/i18n/actions";
import { locales, type Locale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function LanguageSettings() {
  const t = useT();
  const { locale } = useLocale();

  return (
    <section className="overflow-hidden rounded-[1.4rem] bg-[#fffdf7]">
      <p className="px-4 pt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#7c8775]">
        {t("common.language")}
      </p>
      <ul>
        {locales.map((code) => {
          const selected = code === locale;
          return (
            <li key={code} className="border-b border-[#214b3a]/10 last:border-0">
              <button
                type="button"
                onClick={() => {
                  if (code !== locale) void setLocaleAction(code as Locale);
                }}
                className={cn(
                  "flex w-full items-center justify-between px-4 py-4 text-left font-semibold",
                  selected ? "text-[#214b3a]" : "text-[#3d5e4f]",
                )}
              >
                {t(`locale.${code}`)}
                {selected ? <Check className="size-5 text-[#214b3a]" aria-hidden /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
