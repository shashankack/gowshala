"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requirePermission } from "@/server/permissions/check";
import { createLocation, updateLocation } from "@/server/locations/service";

export type FormState = { error?: string; success?: string };

export async function createLocationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requirePermission("settings.manage");
  } catch {
    redirect("/login");
  }

  const parsed = z
    .object({
      name: z.string().min(1),
      code: z.string().optional(),
      description: z.string().optional(),
    })
    .safeParse({
      name: formData.get("name"),
      code: formData.get("code") || undefined,
      description: formData.get("description") || undefined,
    });

  if (!parsed.success) return { error: "Name is required." };

  try {
    await createLocation(parsed.data);
    revalidatePath("/admin/locations");
    return { success: "Location created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to create location" };
  }
}

export async function toggleLocationAction(formData: FormData) {
  try {
    await requirePermission("settings.manage");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive")) === "true";
  await updateLocation(id, { isActive: !isActive });
  redirect("/admin/locations");
}
