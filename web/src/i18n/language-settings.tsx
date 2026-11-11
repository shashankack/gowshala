"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconCheck, IconChevronDown, IconLanguage } from "@/components/icons";
import { setLocaleAction } from "@/i18n/actions";
import { localeMeta, locales, type Locale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/locale-provider";
import { hasSpeechVoice, preloadSpeechVoices } from "@/i18n/speech";
import { cn } from "@/lib/utils";

export function LanguageSettings() {
  const t = useT();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [voicesReady, setVoicesReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = localeMeta[locale];

  useEffect(() => {
    preloadSpeechVoices();
    const refresh = () => setVoicesReady(true);
    refresh();
    window.speechSynthesis?.addEventListener("voiceschanged", refresh);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", refresh);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const voiceCount = voicesReady ? (window.speechSynthesis?.getVoices().length ?? 0) : 0;
  const speechKnown = voiceCount > 0;
  const speechOk = hasSpeechVoice(locale);

  return (
    <Card ref={rootRef} className="gap-0 overflow-hidden rounded-[1.5rem] py-0 shadow-none">
      <Button
        type="button"
        variant="ghost"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("common.language")}
        onClick={() => setOpen((value) => !value)}
        className="h-auto w-full justify-start gap-3 whitespace-normal rounded-none px-4 py-3.5 text-left font-normal"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
          <IconLanguage className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-muted-foreground">
            {t("common.language")}
          </span>
          <span className="mt-0.5 flex items-baseline gap-2">
            <span className="font-semibold text-primary">{current.native}</span>
            {current.english !== current.native ? (
              <span className="text-sm text-muted-foreground">{current.english}</span>
            ) : null}
          </span>
        </span>
        <IconChevronDown
          className={cn("size-5 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </Button>

      {open ? (
        <div className="border-t border-border">
          <ul id={listId} role="listbox" aria-label={t("common.language")} className="p-2">
            {locales.map((code) => {
              const meta = localeMeta[code];
              const selected = code === locale;
              return (
                <li key={code} role="option" aria-selected={selected}>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setOpen(false);
                      if (code !== locale) void setLocaleAction(code as Locale);
                    }}
                    className={cn(
                      "h-auto w-full justify-start gap-3 whitespace-normal rounded-2xl px-3 py-2.5 text-left font-normal",
                      selected && "bg-secondary",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-semibold",
                        selected ? "bg-primary text-primary-foreground" : "bg-secondary text-primary",
                      )}
                    >
                      {meta.badge}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-primary">{meta.native}</span>
                      <span className="block text-sm text-muted-foreground">{meta.english}</span>
                    </span>
                    {selected ? <IconCheck className="size-5 text-primary" /> : null}
                  </Button>
                </li>
              );
            })}
          </ul>
          {speechKnown ? (
            <p className="px-4 pb-3 text-xs leading-relaxed text-muted-foreground">
              {speechOk
                ? t("speech.available")
                : t("speech.missing", { language: current.native })}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
