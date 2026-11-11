"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { apiPost } from "@/lib/api/client";
import { apiErrorKey, apiErrorMessage, isAuthError } from "@/lib/api/errors";
import { farmDateKey } from "@/lib/formatting/farm-time";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

function revalidateFinance() {
  revalidatePath("/admin/finance");
  revalidatePath("/employee/finance");
  revalidatePath("/supervisor");
  revalidatePath("/employee/today");
  revalidatePath("/admin");
}

export async function createExpenseAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const presetId = String(formData.get("presetId") ?? "").trim();
  if (presetId) {
    const parsed = z
      .object({
        presetId: z.string().min(1),
        expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .safeParse({
        presetId,
        expenseDate: formData.get("expenseDate") || farmDateKey(),
      });
    if (!parsed.success) return { error: t("errors.finance.invalidExpense") };
    try {
      await apiPost("/api/v1/finance", {
        action: "createExpense",
        presetId: parsed.data.presetId,
        expenseDate: parsed.data.expenseDate,
      });
    } catch (error) {
      if (isAuthError(error)) redirect("/login");
      return {
        error: translateActionError(apiErrorMessage(error), "errors.finance.failedCreateExpense", t),
      };
    }
    revalidateFinance();
    return { success: t("success.expenseSubmitted") };
  }

  const parsed = z
    .object({
      categoryId: z.string().min(1),
      amount: z.coerce.number().positive(),
      expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      description: z.string().min(3),
    })
    .safeParse({
      categoryId: formData.get("categoryId"),
      amount: formData.get("amount"),
      expenseDate: formData.get("expenseDate") || farmDateKey(),
      description: formData.get("description"),
    });

  if (!parsed.success) return { error: t("errors.finance.invalidExpense") };

  try {
    await apiPost("/api/v1/finance", { action: "createExpense", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.finance.failedCreateExpense", t),
    };
  }
  revalidateFinance();
  return { success: t("success.expenseSubmitted") };
}

export async function createRequestAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const amountRaw = String(formData.get("amount") ?? "").trim();
  const parsed = z
    .object({
      typeId: z.string().min(1),
      title: z.string().min(2),
      description: z.string().min(3),
      amount: z.coerce.number().positive().optional(),
      priority: z.enum(["LOW", "NORMAL", "HIGH"]).default("NORMAL"),
    })
    .safeParse({
      typeId: formData.get("typeId"),
      title: formData.get("title"),
      description: formData.get("description"),
      amount: amountRaw ? Number(amountRaw) : undefined,
      priority: formData.get("priority") || "NORMAL",
    });

  if (!parsed.success) return { error: t("errors.finance.invalidRequest") };

  try {
    await apiPost("/api/v1/finance", {
      action: "createRequest",
      typeId: parsed.data.typeId,
      title: parsed.data.title,
      description: parsed.data.description,
      amount: parsed.data.amount,
      priority: parsed.data.priority,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.finance.failedCreateRequest", t),
    };
  }
  revalidateFinance();
  return { success: t("success.requestSubmitted") };
}

function decisionToApi(decision: string): "approve" | "reject" | null {
  if (decision === "APPROVED") return "approve";
  if (decision === "REJECTED") return "reject";
  return null;
}

export async function decideExpenseAction(formData: FormData) {
  const decision = String(formData.get("decision") ?? "");
  const expenseId = String(formData.get("expenseId") ?? "");
  const note = String(formData.get("note") ?? "") || undefined;
  const returnTo = String(formData.get("returnTo") ?? "/admin/finance");

  const apiDecision = decisionToApi(decision);
  if (!apiDecision) {
    redirect(`${returnTo}?error=${encodeURIComponent("errors.finance.invalidDecision")}`);
  }

  try {
    await apiPost("/api/v1/finance", {
      action: "decideExpense",
      id: expenseId,
      decision: apiDecision,
      note,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.finance.failedDecide");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateFinance();
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/finance");
}

export async function decideRequestAction(formData: FormData) {
  const decision = String(formData.get("decision") ?? "");
  const requestId = String(formData.get("requestId") ?? "");
  const note = String(formData.get("note") ?? "") || undefined;
  const returnTo = String(formData.get("returnTo") ?? "/admin/finance");

  const apiDecision = decisionToApi(decision);
  if (!apiDecision) {
    redirect(`${returnTo}?error=${encodeURIComponent("errors.finance.invalidDecision")}`);
  }

  try {
    await apiPost("/api/v1/finance", {
      action: "decideRequest",
      id: requestId,
      decision: apiDecision,
      note,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.finance.failedDecide");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateFinance();
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/finance");
}

export async function setExpenseCustomAllowedAction(formData: FormData) {
  const allowed = String(formData.get("allowed") ?? "") === "1";
  try {
    await apiPost("/api/v1/finance", { action: "setCustomAllowed", allowed });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidateFinance();
  redirect("/admin/finance");
}

export async function createExpenseCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: t("errors.finance.invalidCategory") };
  try {
    await apiPost("/api/v1/finance", { action: "createCategory", name });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.finance.failedCreateCategory", t),
    };
  }
  revalidateFinance();
  return { success: t("success.expenseCategoryCreated") };
}

export async function toggleExpenseCategoryAction(formData: FormData) {
  const categoryId = String(formData.get("categoryId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  try {
    await apiPost("/api/v1/finance", { action: "toggleCategory", id: categoryId, isActive });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidateFinance();
  redirect("/admin/finance");
}

export async function createExpensePresetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      categoryId: z.string().min(1),
      name: z.string().min(2),
      description: z.string().min(3),
      amount: z.coerce.number().positive(),
    })
    .safeParse({
      categoryId: formData.get("categoryId"),
      name: formData.get("name"),
      description: formData.get("description"),
      amount: formData.get("amount"),
    });

  if (!parsed.success) return { error: t("errors.finance.invalidPreset") };

  try {
    await apiPost("/api/v1/finance", { action: "createPreset", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.finance.failedCreatePreset", t),
    };
  }
  revalidateFinance();
  return { success: t("success.expensePresetCreated") };
}

export async function toggleExpensePresetAction(formData: FormData) {
  const presetId = String(formData.get("presetId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  try {
    await apiPost("/api/v1/finance", { action: "togglePreset", id: presetId, isActive });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidateFinance();
  redirect("/admin/finance");
}
