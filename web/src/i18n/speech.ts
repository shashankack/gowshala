import { localeMeta, type Locale } from "@/i18n/config";

function normalizeLang(value: string) {
  return value.replace("_", "-").toLowerCase();
}

function scoreVoice(voice: SpeechSynthesisVoice, locale: Locale) {
  const meta = localeMeta[locale];
  const lang = normalizeLang(voice.lang || "");
  const name = voice.name.toLowerCase();
  const wanted = meta.speech.map(normalizeLang);
  const prefixes = [...new Set(wanted.map((tag) => tag.split("-")[0] ?? tag))];

  let score = 0;
  if (wanted.includes(lang)) score += 80;
  else if (prefixes.some((prefix) => lang === prefix || lang.startsWith(`${prefix}-`))) score += 50;
  if (meta.voiceNames.some((hint) => name.includes(hint.toLowerCase()))) score += 40;
  if (locale !== "en" && /en[-_]|english/.test(name) && score < 50) score -= 30;
  if (voice.localService) score += 4;
  if (voice.default) score += 1;
  return score;
}

export function pickSpeechVoice(voices: SpeechSynthesisVoice[], locale: Locale) {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const voice of voices) {
    const score = scoreVoice(voice, locale);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return bestScore >= 40 ? best : null;
}

export function hasSpeechVoice(locale: Locale) {
  if (typeof window === "undefined" || !window.speechSynthesis) return false;
  return pickSpeechVoice(window.speechSynthesis.getVoices(), locale) != null;
}

export function preloadSpeechVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.getVoices();
}

export function speakInLocale(text: string, locale: Locale) {
  const synth = window.speechSynthesis;
  if (!synth || !text.trim()) return;

  const speakNow = () => {
    const utterance = new SpeechSynthesisUtterance(text.trim());
    const voice = pickSpeechVoice(synth.getVoices(), locale);
    utterance.lang = voice?.lang || localeMeta[locale].speech[0] || "en-IN";
    utterance.rate = locale === "en" ? 0.95 : 0.88;
    if (voice) utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
  };

  if (synth.getVoices().length > 0) {
    speakNow();
    return;
  }

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    synth.removeEventListener("voiceschanged", start);
    speakNow();
  };
  synth.addEventListener("voiceschanged", start);
  synth.getVoices();
  window.setTimeout(start, 350);
}
