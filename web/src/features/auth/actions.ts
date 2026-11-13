"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import type { Translator } from "@/i18n/get-dictionary";
import { forgetCachedMe } from "@/lib/api/auth";
import { apiPost } from "@/lib/api/client";
import { clearWebSessionToken, getWebSessionToken, setWebSessionToken } from "@/lib/api/session";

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

type LoginResult = {
  ok: boolean;
  token: string;
  roles: string[];
  redirectTo?: string;
  displayName?: string;
};

function destinationFor(result: LoginResult) {
  if (result.redirectTo && result.redirectTo.startsWith("/")) return result.redirectTo;
  if (result.roles?.includes("ADMIN") || result.roles?.includes("SUPERVISOR")) return "/admin";
  return "/employee/today";
}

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

  let result: LoginResult;
  try {
    result = await apiPost<LoginResult>("/api/v1/auth/login", {
      mode: "admin",
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (!result?.token) return { error: t("errors.auth.loginFailed") };
    await setWebSessionToken(result.token);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateAuthError(t, message) };
  }

  redirect(destinationFor(result));
}

export async function employeeLoginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const t = await getTranslator();

  const parsed = employeeSchema.safeParse({
    identifier: formData.get("identifier"),
    pin: formData.get("pin"),
  });

  if (!parsed.success) {
    return { error: t("errors.auth.invalidEmployeePinInput") };
  }

  let result: LoginResult;
  try {
    result = await apiPost<LoginResult>("/api/v1/auth/login", {
      mode: "employee",
      identifier: parsed.data.identifier,
      pin: parsed.data.pin,
    });
    if (!result?.token) return { error: t("errors.auth.loginFailed") };
    await setWebSessionToken(result.token);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateAuthError(t, message) };
  }

  redirect(destinationFor(result));
}

export async function logoutAction() {
  try {
    await apiPost("/api/v1/auth/logout");
  } catch {
    // Token may already be invalid; clear the local session regardless.
  }
  const token = await getWebSessionToken();
  if (token) forgetCachedMe(token);
  await clearWebSessionToken();
  redirect("/login");
}
