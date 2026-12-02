"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { apiPost } from "@/lib/api/client";
import { apiErrorKey, apiErrorMessage, isAuthError } from "@/lib/api/errors";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

function revalidateMilk(sessionId?: string) {
  revalidatePath("/admin/milk");
  revalidatePath("/employee/milk");
  revalidatePath("/employee/task", "layout");
  revalidatePath("/supervisor");
  if (sessionId) {
    revalidatePath(`/admin/milk/${sessionId}`);
    revalidatePath(`/employee/milk/${sessionId}`);
  }
}

export async function openMilkSessionAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      shift: z.enum(["MORNING", "EVENING", "CUSTOM"]),
      notes: z.string().optional(),
      returnTo: z.string().optional(),
    })
    .safeParse({
      shift: formData.get("shift") || "MORNING",
      notes: String(formData.get("notes") ?? "") || undefined,
      returnTo: String(formData.get("returnTo") ?? "") || undefined,
    });

  if (!parsed.success) return { error: t("errors.milk.invalidSession") };

  let sessionId: string;
  try {
    const result = await apiPost<{ ok: boolean; session?: { id: string } | null }>(
      "/api/v1/milk",
      {
        action: "open",
        shift: parsed.data.shift,
        notes: parsed.data.notes,
      },
    );
    if (!result.session) return { error: t("errors.milk.failedOpenSession") };
    sessionId = result.session.id;
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.milk.failedOpenSession", t),
    };
  }

  revalidateMilk(sessionId);
  const base = parsed.data.returnTo?.startsWith("/employee") ? "/employee/milk" : "/admin/milk";
  redirect(`${base}/${sessionId}`);
}

export async function completeMilkSessionAction(formData: FormData) {
  const sessionId = String(formData.get("sessionId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "/admin/milk");
  try {
    await apiPost("/api/v1/milk", { action: "complete", sessionId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.milk.failedCompleteSession");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateMilk(sessionId);
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/milk");
}

export async function reopenMilkSessionAction(formData: FormData) {
  const sessionId = String(formData.get("sessionId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? `/admin/milk/${sessionId}`);
  try {
    await apiPost("/api/v1/milk", { action: "reopen", sessionId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.milk.failedReopenSession");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateMilk(sessionId);
  redirect(returnTo.startsWith("/") ? returnTo : `/admin/milk/${sessionId}`);
}

export async function saveMilkEntryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      sessionId: z.string().min(1),
      cowId: z.string().min(1),
      litres: z.coerce.number().positive().max(80),
      notes: z.string().optional(),
    })
    .safeParse({
      sessionId: formData.get("sessionId"),
      cowId: formData.get("cowId"),
      litres: formData.get("litres"),
      notes: String(formData.get("notes") ?? "") || undefined,
    });

  if (!parsed.success) {
    const litresInvalid = parsed.error.issues.some((issue) => issue.path[0] === "litres");
    return { error: t(litresInvalid ? "errors.milk.invalidLitres" : "errors.milk.failedSaveEntry") };
  }

  try {
    await apiPost("/api/v1/milk", {
      action: "saveEntry",
      sessionId: parsed.data.sessionId,
      cowId: parsed.data.cowId,
      litres: parsed.data.litres,
      notes: parsed.data.notes,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.milk.failedSaveEntry", t),
    };
  }
  revalidateMilk(parsed.data.sessionId);
  return { success: t("success.milkEntrySaved") };
}
