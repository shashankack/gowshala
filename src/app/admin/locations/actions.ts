"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { createLocation, updateLocation } from "@/server/locations/service";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

export async function createLocationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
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

  if (!parsed.success) return { error: t("errors.location.nameRequired") };

  try {
    await createLocation(parsed.data);
    revalidatePath("/admin/locations");
    return { success: t("success.locationCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.location.failedCreateLocation", t) };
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
