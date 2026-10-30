"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";

import { IconCheck, IconChevronDown, IconLanguage } from "@/components/icons";
import { setLocaleAction } from "@/i18n/actions";
import { localeMeta, locales, type Locale } from "@/i18n/config";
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
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const compact = size === "sm";
  const current = localeMeta[locale];

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pick(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    startTransition(() => {
      void setLocaleAction(next);
    });
  }

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        type="button"
        aria-label={t("common.language")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={pending}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border border-border bg-card font-semibold text-card-foreground shadow-sm transition-colors",
          "hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          "disabled:cursor-not-allowed disabled:opacity-60",
          compact ? "h-9 gap-1.5 px-2.5 text-xs" : "h-10 gap-2 px-3.5 text-sm",
        )}
      >
        <IconLanguage className={cn("shrink-0 opacity-80", compact ? "size-3.5" : "size-4")} />
        <span className="max-w-[8rem] truncate">{current.native}</span>
        <IconChevronDown
          className={cn(
            "shrink-0 opacity-60 transition-transform",
            compact ? "size-3.5" : "size-4",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("common.language")}
          className={cn(
            "absolute right-0 z-50 mt-2 min-w-[13.5rem] overflow-hidden rounded-2xl border border-border bg-card p-1 text-foreground shadow-lg",
            "ring-1 ring-black/5 dark:ring-white/10",
          )}
        >
          {locales.map((code) => {
            const meta = localeMeta[code];
            const selected = code === locale;
            return (
              <li key={code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => pick(code)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                    selected ? "bg-primary-soft text-foreground" : "text-foreground hover:bg-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold",
                      selected ? "bg-primary text-primary-foreground" : "bg-secondary",
                    )}
                  >
                    {meta.badge}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight">{meta.native}</span>
                    <span className="block text-xs text-muted-foreground">{meta.english}</span>
                  </span>
                  {selected ? <IconCheck className="size-4 text-primary" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
