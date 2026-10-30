"use client";

import { Volume2 } from "lucide-react";

import { useLocale } from "@/i18n/locale-provider";

const SPEECH_LANG: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  mwr: "hi-IN",
};

export function SpeakButton({ text, label }: { text: string; label: string }) {
  const { locale } = useLocale();

  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-[#f3eee4] text-[#214b3a]"
      onClick={() => {
        const synth = window.speechSynthesis;
        if (!synth || !text.trim()) return;
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LANG[locale] ?? "en-IN";
        utterance.rate = 0.95;
        synth.speak(utterance);
      }}
    >
      <Volume2 className="size-5" />
    </button>
  );
}
