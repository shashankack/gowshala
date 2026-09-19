"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { requirePermission } from "@/server/permissions/check";
import {
  approveExpense,
  approveRequest,
  createEmployeeRequest,
  createExpense,
  createExpenseCategory,
  createExpenseFromPreset,
  createExpensePreset,
  rejectExpense,
  rejectRequest,
  setExpenseCategoryActive,
  setExpenseCustomAllowed,
  setExpensePresetActive,
} from "@/server/finance/service";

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
  let user;
  try {
    user = await requirePermission("expense.create");
  } catch {
    redirect("/login");
  }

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
      await createExpenseFromPreset({
        userId: user.id,
        presetId: parsed.data.presetId,
        expenseDate: parsed.data.expenseDate,
      });
      revalidateFinance();
      return { success: t("success.expenseSubmitted") };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      return { error: translateActionError(message, "errors.finance.failedCreateExpense", t) };
    }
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
    await createExpense({ userId: user.id, ...parsed.data });
    revalidateFinance();
    return { success: t("success.expenseSubmitted") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.finance.failedCreateExpense", t) };
  }
}

export async function createRequestAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  let user;
  try {
    user = await requirePermission("request.create");
  } catch {
    redirect("/login");
  }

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
    await createEmployeeRequest({
      userId: user.id,
      typeId: parsed.data.typeId,
      title: parsed.data.title,
      description: parsed.data.description,
      amount: parsed.data.amount,
      priority: parsed.data.priority,
    });
    revalidateFinance();
    return { success: t("success.requestSubmitted") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.finance.failedCreateRequest", t) };
  }
}

export async function decideExpenseAction(formData: FormData) {
  const decision = String(formData.get("decision") ?? "");
  const expenseId = String(formData.get("expenseId") ?? "");
  const note = String(formData.get("note") ?? "") || undefined;
  const returnTo = String(formData.get("returnTo") ?? "/admin/finance");

  let user;
  try {
    user = await requirePermission(decision === "APPROVED" ? "expense.approve" : "expense.reject");
  } catch {
    redirect("/login");
  }

  try {
    if (decision === "APPROVED") await approveExpense(expenseId, user.id, note);
    else if (decision === "REJECTED") await rejectExpense(expenseId, user.id, note);
    else throw new Error("errors.finance.invalidDecision");
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.finance.failedDecide";
    const key = message.startsWith("errors.") ? message : "errors.finance.failedDecide";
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

  let user;
  try {
    user = await requirePermission(decision === "APPROVED" ? "request.approve" : "request.reject");
  } catch {
    redirect("/login");
  }

  try {
    if (decision === "APPROVED") await approveRequest(requestId, user.id, note);
    else if (decision === "REJECTED") await rejectRequest(requestId, user.id, note);
    else throw new Error("errors.finance.invalidDecision");
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.finance.failedDecide";
    const key = message.startsWith("errors.") ? message : "errors.finance.failedDecide";
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidateFinance();
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/finance");
}

export async function setExpenseCustomAllowedAction(formData: FormData) {
  try {
    await requirePermission("settings.manage");
  } catch {
    try {
      await requirePermission("expense.approve");
    } catch {
      redirect("/login");
    }
  }
  const allowed = String(formData.get("allowed") ?? "") === "1";
  await setExpenseCustomAllowed(allowed);
  revalidateFinance();
  redirect("/admin/finance");
}

export async function createExpenseCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("settings.manage");
  } catch {
    try {
      await requirePermission("expense.approve");
    } catch {
      redirect("/login");
    }
  }
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { error: t("errors.finance.invalidCategory") };
  try {
    await createExpenseCategory({ name });
    revalidateFinance();
    return { success: t("success.expenseCategoryCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.finance.failedCreateCategory", t) };
  }
}

export async function toggleExpenseCategoryAction(formData: FormData) {
  try {
    await requirePermission("settings.manage");
  } catch {
    try {
      await requirePermission("expense.approve");
    } catch {
      redirect("/login");
    }
  }
  const categoryId = String(formData.get("categoryId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  await setExpenseCategoryActive(categoryId, isActive);
  revalidateFinance();
  redirect("/admin/finance");
}

export async function createExpensePresetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("settings.manage");
  } catch {
    try {
      await requirePermission("expense.approve");
    } catch {
      redirect("/login");
    }
  }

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
    await createExpensePreset(parsed.data);
    revalidateFinance();
    return { success: t("success.expensePresetCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.finance.failedCreatePreset", t) };
  }
}

export async function toggleExpensePresetAction(formData: FormData) {
  try {
    await requirePermission("settings.manage");
  } catch {
    try {
      await requirePermission("expense.approve");
    } catch {
      redirect("/login");
    }
  }
  const presetId = String(formData.get("presetId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  await setExpensePresetActive(presetId, isActive);
  revalidateFinance();
  redirect("/admin/finance");
}
