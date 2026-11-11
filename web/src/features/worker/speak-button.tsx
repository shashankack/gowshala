"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { IconSpeak } from "@/components/icons";
import { useLocale } from "@/i18n/locale-provider";
import { preloadSpeechVoices, speakInLocale } from "@/i18n/speech";

export function SpeakButton({ text, label }: { text: string; label: string }) {
  const { locale } = useLocale();

  useEffect(() => {
    preloadSpeechVoices();
  }, []);

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label={label}
      className="size-11 shrink-0 rounded-full text-primary"
      onClick={() => speakInLocale(text, locale)}
    >
      <IconSpeak className="size-5" />
    </Button>
  );
}
