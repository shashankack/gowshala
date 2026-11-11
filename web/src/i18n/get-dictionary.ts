import type { Locale } from "@/i18n/config";
import { defaultLocale, isLocale } from "@/i18n/config";
import en from "@/i18n/locales/en.json";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: async () => en,
  hi: async () => (await import("@/i18n/locales/hi.json")).default as unknown as Dictionary,
  kn: async () => (await import("@/i18n/locales/kn.json")).default as unknown as Dictionary,
  mwr: async () => (await import("@/i18n/locales/mwr.json")).default as unknown as Dictionary,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function deepMerge<T>(base: T, overlay: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(overlay)) {
    return (overlay as T) ?? base;
  }
  const next: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overlay)) {
    next[key] = key in base ? deepMerge((base as Record<string, unknown>)[key], value) : value;
  }
  return next as T;
}

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  if (!isLocale(locale) || locale === defaultLocale) return en;
  try {
    const overlay = await dictionaries[locale]();
    return deepMerge(en, overlay);
  } catch {
    return en;
  }
}

type Vars = Record<string, string | number | null | undefined>;

function getByPath(dict: Dictionary, path: string): string | undefined {
  const parts = path.split(".");
  let current: unknown = dict;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

function interpolate(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = vars[key];
    return value == null ? "" : String(value);
  });
}

export type Translator = (key: string, vars?: Vars) => string;

export function createTranslator(dictionary: Dictionary, fallback: Dictionary = en): Translator {
  return (key, vars) => {
    const raw = getByPath(dictionary, key) ?? getByPath(fallback, key) ?? key;
    return interpolate(raw, vars);
  };
}
