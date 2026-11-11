"use client";

import { useEffect } from "react";

import { IconSpeak } from "@/components/icons";
import { useLocale } from "@/i18n/locale-provider";
import { preloadSpeechVoices, speakInLocale } from "@/i18n/speech";

export function SpeakButton({ text, label }: { text: string; label: string }) {
  const { locale } = useLocale();

  useEffect(() => {
    preloadSpeechVoices();
  }, []);

  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-[#f3eee4] text-[#214b3a]"
      onClick={() => speakInLocale(text, locale)}
    >
      <IconSpeak className="size-5" />
    </button>
  );
}
