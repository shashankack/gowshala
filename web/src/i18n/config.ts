export const locales = ["en", "hi", "kn", "mwr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const localeCookieName = "gowshala-locale";

export const localeMeta: Record<
  Locale,
  { native: string; english: string; badge: string; speech: string[]; voiceNames: string[] }
> = {
  en: {
    native: "English",
    english: "English",
    badge: "A",
    speech: ["en-IN", "en-GB", "en-US", "en"],
    voiceNames: ["english", "en-in", "en-gb", "en-us"],
  },
  hi: {
    native: "हिन्दी",
    english: "Hindi",
    badge: "अ",
    speech: ["hi-IN", "hi"],
    voiceNames: ["hindi", "हिन्दी", "heera", "kalpana"],
  },
  kn: {
    native: "ಕನ್ನಡ",
    english: "Kannada",
    badge: "ಕ",
    speech: ["kn-IN", "kn"],
    voiceNames: ["kannada", "ಕನ್ನಡ"],
  },
  mwr: {
    native: "मारवाड़ी",
    english: "Marwari",
    badge: "म",
    speech: ["hi-IN", "hi", "mr-IN", "mr"],
    voiceNames: ["hindi", "हिन्दी", "marathi", "मराठी", "heera", "kalpana"],
  },
};

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}
