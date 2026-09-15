import { cookies } from "next/headers";

import { defaultLocale, isLocale, localeCookieName, type Locale } from "@/i18n/config";
import { createTranslator, getDictionary, type Translator } from "@/i18n/get-dictionary";

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const value = jar.get(localeCookieName)?.value;
  return isLocale(value) ? value : defaultLocale;
}

export async function getTranslator(): Promise<Translator> {
  const locale = await getLocale();
  const dictionary = await getDictionary(locale);
  return createTranslator(dictionary);
}
