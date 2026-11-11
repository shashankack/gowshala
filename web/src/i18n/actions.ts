"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { isLocale, localeCookieName, type Locale } from "@/i18n/config";

export async function setLocaleAction(locale: Locale) {
  if (!isLocale(locale)) return;
  const jar = await cookies();
  jar.set(localeCookieName, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}
