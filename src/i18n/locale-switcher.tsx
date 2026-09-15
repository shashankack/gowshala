"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";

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
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const compact = size === "sm";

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
          "inline-flex items-center gap-2 rounded-full border border-border/80 bg-card font-semibold text-foreground shadow-sm transition-colors",
          "hover:border-primary/40 hover:bg-secondary/60",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
          "disabled:cursor-not-allowed disabled:opacity-60",
          compact ? "h-9 gap-1.5 px-2.5 text-xs" : "h-10 gap-2 px-3.5 text-sm",
        )}
      >
        <Languages className={cn("shrink-0 text-primary", compact ? "size-3.5" : "size-4")} />
        <span className="max-w-[7rem] truncate">{t(`locale.${locale}`)}</span>
        <ChevronDown
          className={cn(
            "shrink-0 text-muted-foreground transition-transform",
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
            "absolute right-0 z-50 mt-2 min-w-full overflow-hidden rounded-xl border border-border bg-card p-1 text-foreground shadow-lg",
            "ring-1 ring-black/5 dark:ring-white/10",
          )}
        >
          {locales.map((code) => {
            const selected = code === locale;
            return (
              <li key={code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => pick(code)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                    selected
                      ? "bg-primary/15 text-foreground"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  <span className="flex-1">{t(`locale.${code}`)}</span>
                  {selected ? <Check className="size-4 text-primary" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
