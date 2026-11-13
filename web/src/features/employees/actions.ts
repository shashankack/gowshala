"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { apiPost } from "@/lib/api/client";
import { apiErrorMessage, isAuthError } from "@/lib/api/errors";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

export async function createEmployeeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      employeeCode: z.string().min(1),
      displayName: z.string().min(1),
      phone: z.string().regex(/^[6-9]\d{9}$/),
      team: z.string().optional(),
      pin: z.string().regex(/^\d{4,6}$/),
      role: z.enum(["EMPLOYEE", "SUPERVISOR"]).default("EMPLOYEE"),
    })
    .safeParse({
      employeeCode: formData.get("employeeCode"),
      displayName: formData.get("displayName"),
      phone: String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10),
      team: String(formData.get("team") ?? "") || undefined,
      pin: String(formData.get("pin") ?? ""),
      role: formData.get("role") || "EMPLOYEE",
    });

  if (!parsed.success) {
    return { error: t("errors.employee.codeNamePinRequired") };
  }

  try {
    await apiPost("/api/v1/employees", { action: "create", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.employee.failedCreateEmployee", t),
    };
  }
  revalidatePath("/admin/employees");
  return { success: t("success.employeeCreated") };
}

export async function deactivateEmployeeAction(formData: FormData) {
  const profileId = String(formData.get("profileId") ?? "");
  try {
    await apiPost("/api/v1/employees", { action: "deactivate", profileId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  redirect("/admin/employees");
}

export async function resetEmployeePinAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      profileId: z.string().min(1),
      pin: z.string().regex(/^\d{4,6}$/),
    })
    .safeParse({
      profileId: formData.get("profileId"),
      pin: formData.get("pin"),
    });

  if (!parsed.success) return { error: t("errors.employee.pinDigits") };

  try {
    await apiPost("/api/v1/employees", {
      action: "resetPin",
      profileId: parsed.data.profileId,
      pin: parsed.data.pin,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.employee.failedUpdatePin", t),
    };
  }
  revalidatePath("/admin/employees");
  return { success: t("success.pinUpdated") };
}

export async function updateEmployeeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  const pin = String(formData.get("pin") ?? "").trim();

  const parsed = z
    .object({
      profileId: z.string().min(1),
      employeeCode: z.string().trim().min(1),
      displayName: z.string().trim().min(1),
      phone: z.string().regex(/^[6-9]\d{9}$/),
      team: z.string().optional(),
      pin: z.string().regex(/^\d{4,6}$/).optional(),
      role: z.enum(["EMPLOYEE", "SUPERVISOR"]),
      employmentStatus: z.enum(["ACTIVE", "INACTIVE"]),
    })
    .safeParse({
      profileId: formData.get("profileId"),
      employeeCode: formData.get("employeeCode"),
      displayName: formData.get("displayName"),
      phone: String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10),
      team: String(formData.get("team") ?? "") || undefined,
      pin: pin || undefined,
      role: formData.get("role") || "EMPLOYEE",
      employmentStatus: formData.get("employmentStatus") || "ACTIVE",
    });

  if (!parsed.success) {
    return { error: t("errors.employee.codeNamePinRequired") };
  }

  try {
    await apiPost("/api/v1/employees", { action: "update", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.employee.failedUpdate", t),
    };
  }
  revalidatePath("/admin/employees");
  return { success: t("success.employeeUpdated") };
}
