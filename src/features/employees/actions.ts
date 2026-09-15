"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requirePermission } from "@/server/permissions/check";
import {
  createEmployee,
  deactivateEmployee,
  updateEmployee,
} from "@/server/employees/service";

export type FormState = { error?: string; success?: string };

export async function createEmployeeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requirePermission("employee.create");
  } catch {
    redirect("/login");
  }

  const parsed = z
    .object({
      employeeCode: z.string().min(1),
      displayName: z.string().min(1),
      phone: z.string().optional(),
      team: z.string().optional(),
      pin: z.string().regex(/^\d{4,6}$/),
      role: z.enum(["EMPLOYEE", "SUPERVISOR"]).default("EMPLOYEE"),
    })
    .safeParse({
      employeeCode: formData.get("employeeCode"),
      displayName: formData.get("displayName"),
      phone: formData.get("phone") || undefined,
      team: formData.get("team") || undefined,
      pin: formData.get("pin"),
      role: formData.get("role") || "EMPLOYEE",
    });

  if (!parsed.success) {
    return { error: "Fill employee code, name, and a 4–6 digit PIN." };
  }

  try {
    await createEmployee(parsed.data);
    revalidatePath("/admin/employees");
    return { success: "Employee created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to create employee" };
  }
}

export async function deactivateEmployeeAction(formData: FormData) {
  try {
    await requirePermission("employee.deactivate");
  } catch {
    redirect("/login");
  }
  const profileId = String(formData.get("profileId") ?? "");
  await deactivateEmployee(profileId);
  redirect("/admin/employees");
}

export async function resetEmployeePinAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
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

  if (!parsed.success) return { error: "PIN must be 4–6 digits." };

  try {
    await updateEmployee(parsed.data.profileId, { pin: parsed.data.pin });
    revalidatePath("/admin/employees");
    return { success: "PIN updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to update PIN" };
  }
}
