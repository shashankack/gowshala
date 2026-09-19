"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  completeMilkSession,
  openMilkSession,
  reopenMilkSession,
  upsertMilkEntry,
} from "@/server/milk/service";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

function revalidateMilk(sessionId?: string) {
  revalidatePath("/admin/milk");
  revalidatePath("/employee/milk");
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
  let user;
  try {
    user = await requirePermission("milk.create");
  } catch {
    redirect("/login");
  }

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
    const session = await openMilkSession({
      userId: user.id,
      shift: parsed.data.shift,
      notes: parsed.data.notes,
    });
    if (!session) return { error: t("errors.milk.failedOpenSession") };
    sessionId = session.id;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.milk.failedOpenSession", t) };
  }

  revalidateMilk(sessionId);
  const base = parsed.data.returnTo?.startsWith("/employee") ? "/employee/milk" : "/admin/milk";
  redirect(`${base}/${sessionId}`);
}

export async function completeMilkSessionAction(formData: FormData) {
  try {
    await requirePermission("milk.create");
  } catch {
    redirect("/login");
  }
  const sessionId = String(formData.get("sessionId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "/admin/milk");
  try {
    await completeMilkSession(sessionId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.milk.failedCompleteSession";
    const key = message.startsWith("errors.") ? message : "errors.milk.failedCompleteSession";
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateMilk(sessionId);
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/milk");
}

export async function reopenMilkSessionAction(formData: FormData) {
  let user;
  try {
    user = await requirePermission("milk.correct");
  } catch {
    try {
      user = await requirePermission("milk.create");
    } catch {
      redirect("/login");
    }
  }
  const sessionId = String(formData.get("sessionId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? `/admin/milk/${sessionId}`);
  try {
    await reopenMilkSession(sessionId, user.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.milk.failedReopenSession";
    const key = message.startsWith("errors.") ? message : "errors.milk.failedReopenSession";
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
  let user;
  try {
    user = await requirePermission("milk.create");
  } catch {
    redirect("/login");
  }

  const parsed = z
    .object({
      sessionId: z.string().uuid(),
      cowId: z.string().uuid(),
      litres: z.coerce.number().positive(),
      notes: z.string().optional(),
    })
    .safeParse({
      sessionId: formData.get("sessionId"),
      cowId: formData.get("cowId"),
      litres: formData.get("litres"),
      notes: String(formData.get("notes") ?? "") || undefined,
    });

  if (!parsed.success) return { error: t("errors.milk.invalidLitres") };

  try {
    await upsertMilkEntry({
      sessionId: parsed.data.sessionId,
      cowId: parsed.data.cowId,
      litres: parsed.data.litres,
      userId: user.id,
      notes: parsed.data.notes,
    });
    revalidateMilk(parsed.data.sessionId);
    return { success: t("success.milkEntrySaved") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.milk.failedSaveEntry", t) };
  }
}
