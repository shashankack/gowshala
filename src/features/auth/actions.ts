"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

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

export type AuthActionState = {
  error?: string;
};

export async function adminLoginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = adminSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid email and password." };
  }

  try {
    const result = await loginWithEmailPassword(parsed.data.email, parsed.data.password);
    const roles = await getUserRoles(result.userId);
    if (roles.includes("ADMIN")) redirect("/admin");
    if (roles.includes("SUPERVISOR")) redirect("/supervisor");
    redirect("/employee/today");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Login failed" };
  }
}

export async function employeeLoginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const hdrs = await headers();
  if (!isEmployeeUiDevBypass() && !isMobileUserAgent(hdrs.get("user-agent"))) {
    return { error: "Employee login is only allowed from a mobile phone." };
  }

  const parsed = employeeSchema.safeParse({
    identifier: formData.get("identifier"),
    pin: formData.get("pin"),
  });

  if (!parsed.success) {
    return { error: "Enter employee code/phone and a 4–6 digit PIN." };
  }

  try {
    const result = await loginWithEmployeePin(parsed.data.identifier, parsed.data.pin);
    const roles = await getUserRoles(result.userId);
    if (roles.includes("ADMIN")) redirect("/admin");
    if (roles.includes("SUPERVISOR")) redirect("/supervisor");
    redirect("/employee/today");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Login failed" };
  }
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
