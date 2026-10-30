"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  createEmployee,
  deactivateEmployee,
  updateEmployee,
} from "@/server/employees/service";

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
  let user;
  try {
    user = await requirePermission("employee.create");
  } catch {
    redirect("/login");
  }

  const parsed = z
    .object({
      employeeCode: z.string().min(1),
      displayName: z.string().min(1),
      phone: z.string().min(10),
      team: z.string().optional(),
      pin: z.string().optional(),
      role: z.enum(["EMPLOYEE", "SUPERVISOR"]).default("EMPLOYEE"),
    })
    .safeParse({
      employeeCode: formData.get("employeeCode"),
      displayName: formData.get("displayName"),
      phone: formData.get("phone") || undefined,
      team: formData.get("team") || undefined,
      pin: String(formData.get("pin") ?? "") || undefined,
      role: formData.get("role") || "EMPLOYEE",
    });

  if (!parsed.success) {
    return { error: t("errors.employee.codeNamePinRequired") };
  }

  try {
    await createEmployee({ ...parsed.data, actorId: user.id });
    revalidatePath("/admin/employees");
    return { success: t("success.employeeCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.employee.failedCreateEmployee", t) };
  }
}

export async function deactivateEmployeeAction(formData: FormData) {
  let user;
  try {
    user = await requirePermission("employee.deactivate");
  } catch {
    redirect("/login");
  }
  const profileId = String(formData.get("profileId") ?? "");
  await deactivateEmployee(profileId, user.id);
  redirect("/admin/employees");
}

export async function resetEmployeePinAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("employee.update");
  } catch {
    redirect("/login");
  }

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
    await updateEmployee(parsed.data.profileId, { pin: parsed.data.pin });
    revalidatePath("/admin/employees");
    return { success: t("success.pinUpdated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.employee.failedUpdatePin", t) };
  }
}
