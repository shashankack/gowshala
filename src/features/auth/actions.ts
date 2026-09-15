"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import type { Translator } from "@/i18n/get-dictionary";
import { loginWithEmailPassword, loginWithEmployeePin } from "@/server/auth/login";
import { destroySession } from "@/server/auth/session";
import { isEmployeeUiDevBypass } from "@/lib/env/runtime";
import { isMobileUserAgent } from "@/lib/utils/mobile";
import { getUserRoles } from "@/server/permissions/check";

const adminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const employeeSchema = z.object({
  identifier: z.string().min(1),
  pin: z.string().regex(/^\d{4,6}$/),
});

const AUTH_ERROR_EN_TO_KEY: Record<string, string> = {
  "Invalid email or password": "errors.auth.invalidEmailOrPassword",
  "Invalid employee code/phone or PIN": "errors.auth.invalidEmployeeCodeOrPin",
  "Too many login attempts. Try again later.": "errors.auth.tooManyLoginAttempts",
};

function translateAuthError(t: Translator, message: string): string {
  if (message.startsWith("errors.")) return t(message);
  const key = AUTH_ERROR_EN_TO_KEY[message];
  if (key) return t(key);
  return t("errors.auth.loginFailed");
}

export type AuthActionState = {
  error?: string;
};

export async function adminLoginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const t = await getTranslator();

  const parsed = adminSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: t("errors.auth.invalidEmailPassword") };
  }

  try {
    const result = await loginWithEmailPassword(parsed.data.email, parsed.data.password);
    const roles = await getUserRoles(result.userId);
    if (roles.includes("ADMIN")) redirect("/admin");
    if (roles.includes("SUPERVISOR")) redirect("/supervisor");
    redirect("/employee/today");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateAuthError(t, message) };
  }
}

export async function employeeLoginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const t = await getTranslator();
  const hdrs = await headers();
  if (!isEmployeeUiDevBypass() && !isMobileUserAgent(hdrs.get("user-agent"))) {
    return { error: t("errors.auth.employeeMobileOnly") };
  }

  const parsed = employeeSchema.safeParse({
    identifier: formData.get("identifier"),
    pin: formData.get("pin"),
  });

  if (!parsed.success) {
    return { error: t("errors.auth.invalidEmployeePinInput") };
  }

  try {
    const result = await loginWithEmployeePin(parsed.data.identifier, parsed.data.pin);
    const roles = await getUserRoles(result.userId);
    if (roles.includes("ADMIN")) redirect("/admin");
    if (roles.includes("SUPERVISOR")) redirect("/supervisor");
    redirect("/employee/today");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateAuthError(t, message) };
  }
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
