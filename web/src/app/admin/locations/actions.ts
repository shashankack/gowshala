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

export async function createLocationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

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
    await apiPost("/api/v1/locations", { action: "create", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(
        apiErrorMessage(error),
        "errors.location.failedCreateLocation",
        t,
      ),
    };
  }

  revalidatePath("/admin/locations");
  return { success: t("success.locationCreated") };
}

export async function toggleLocationAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive")) === "true";
  try {
    await apiPost("/api/v1/locations", { action: "toggle", id, isActive: !isActive });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  redirect("/admin/locations");
}
