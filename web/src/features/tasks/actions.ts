"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { apiPost } from "@/lib/api/client";
import { apiErrorKey, apiErrorMessage, isAuthError } from "@/lib/api/errors";

const templateFormSchema = z.object({
  name: z.string().min(1),
  categoryId: z.string().min(1),
  instructions: z.string().optional(),
  assigneeId: z.string().min(1),
  proofType: z.enum(["NONE", "VIDEO"]).default("NONE"),
  scheduleType: z.enum(["ONE_TIME", "DAILY", "EVERY_N_DAYS", "WEEKDAYS"]),
  windowStart: z.string().regex(/^\d{2}:\d{2}$/),
  windowEnd: z.string().regex(/^\d{2}:\d{2}$/),
  intervalDays: z.number().int().positive().optional(),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  graceMinutes: z.number().int().nonnegative().default(15),
  horizonWeeks: z.number().int().min(1).max(8).default(1),
});

function clockHm(value: FormDataEntryValue | null) {
  const raw = String(value ?? "");
  const match = raw.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : raw;
}

function parseTemplateForm(formData: FormData) {
  const weekdaysRaw = String(formData.get("weekdays") ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !Number.isNaN(n));

  return templateFormSchema.safeParse({
    name: formData.get("name"),
    categoryId: formData.get("categoryId"),
    instructions: formData.get("instructions") || undefined,
    assigneeId: formData.get("assigneeId"),
    proofType: formData.get("proofType") || "NONE",
    scheduleType: formData.get("scheduleType"),
    windowStart: clockHm(formData.get("windowStart")),
    windowEnd: clockHm(formData.get("windowEnd")),
    intervalDays: formData.get("intervalDays")
      ? Number(formData.get("intervalDays"))
      : undefined,
    weekdays: weekdaysRaw.length ? weekdaysRaw : undefined,
    graceMinutes: formData.get("graceMinutes")
      ? Number(formData.get("graceMinutes"))
      : 15,
    horizonWeeks: formData.get("horizonWeeks")
      ? Number(formData.get("horizonWeeks"))
      : 1,
  });
}

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

function revalidateTasks() {
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  revalidatePath("/supervisor");
}

export async function createCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      name: z.string().min(1),
      code: z.string().min(1),
    })
    .safeParse({
      name: formData.get("name"),
      code: formData.get("code"),
    });

  if (!parsed.success) return { error: t("errors.tasks.nameAndCodeRequired") };

  try {
    await apiPost("/api/v1/tasks", { action: "createCategory", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.tasks.failedCreateCategory", t),
    };
  }
  revalidatePath("/admin/tasks");
  return { success: t("success.categoryCreated") };
}

export async function createTemplateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = parseTemplateForm(formData);
  if (!parsed.success) {
    return { error: t("errors.tasks.templateFieldsRequired") };
  }

  try {
    await apiPost("/api/v1/tasks", {
      action: "createTemplate",
      ...parsed.data,
      assigneeType: "USER",
      scopeType: "GENERAL",
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.tasks.failedCreateTemplate", t),
    };
  }
  revalidateTasks();
  return { success: t("success.taskTemplateCreated") };
}

export async function updateCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      categoryId: z.string().min(1),
      name: z.string().min(1),
      code: z.string().min(1),
    })
    .safeParse({
      categoryId: formData.get("categoryId"),
      name: formData.get("name"),
      code: formData.get("code"),
    });

  if (!parsed.success) return { error: t("errors.tasks.nameAndCodeRequired") };

  try {
    await apiPost("/api/v1/tasks", {
      action: "updateCategory",
      id: parsed.data.categoryId,
      name: parsed.data.name,
      code: parsed.data.code,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.tasks.failedUpdateCategory", t),
    };
  }
  revalidatePath("/admin/tasks");
  return { success: t("success.categoryUpdated") };
}

export async function updateTemplateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();

  const templateId = String(formData.get("templateId") ?? "");
  if (!templateId) return { error: t("errors.tasks.templateNotFound") };

  const parsed = parseTemplateForm(formData);
  if (!parsed.success) {
    return { error: t("errors.tasks.templateFieldsRequired") };
  }

  try {
    await apiPost("/api/v1/tasks", {
      action: "updateTemplate",
      id: templateId,
      ...parsed.data,
      assigneeType: "USER",
      scopeType: "GENERAL",
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.tasks.failedUpdateTemplate", t),
    };
  }
  revalidateTasks();
  return { success: t("success.taskTemplateUpdated") };
}

export async function setTemplateActiveAction(formData: FormData) {
  const id = String(formData.get("templateId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  if (!id) redirect("/admin/tasks?error=errors.tasks.templateNotFound");
  try {
    await apiPost("/api/v1/tasks", { action: "setTemplateActive", id, isActive });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.tasks.failedUpdateTemplate");
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidateTasks();
  redirect(`/admin/tasks?activated=${isActive ? "1" : "0"}`);
}

export async function deleteCategoryAction(formData: FormData) {
  const id = String(formData.get("categoryId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.categoryNotFound");
  try {
    await apiPost("/api/v1/tasks", { action: "deleteCategory", id });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.tasks.failedDeleteCategory");
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidateTasks();
  redirect("/admin/tasks?deleted=category");
}

export async function deleteTemplateAction(formData: FormData) {
  const id = String(formData.get("templateId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.templateNotFound");
  try {
    await apiPost("/api/v1/tasks", { action: "deleteTemplate", id });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.tasks.failedDeleteTemplate");
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidateTasks();
  redirect("/admin/tasks?deleted=template");
}

export async function deleteTaskInstanceAction(formData: FormData) {
  const id = String(formData.get("taskId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.taskNotFound");
  try {
    await apiPost("/api/v1/tasks", { action: "deleteInstance", id });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.tasks.failedDeleteTask");
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidateTasks();
  redirect("/admin/tasks?deleted=task");
}

export async function startTaskAction(formData: FormData) {
  try {
    await apiPost("/api/v1/tasks", {
      action: "start",
      taskId: String(formData.get("taskId") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidatePath("/employee/today");
  redirect("/employee/today");
}

export async function completeTaskAction(formData: FormData) {
  try {
    await apiPost("/api/v1/tasks", {
      action: "complete",
      taskId: String(formData.get("taskId") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.proof.requiredBeforeComplete");
    redirect(`/employee/today?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/today");
  redirect("/employee/today");
}

export async function verifyTaskAction(formData: FormData) {
  const returnTo = String(formData.get("returnTo") ?? "/admin/board");
  try {
    await apiPost("/api/v1/tasks", {
      action: "verify",
      taskId: String(formData.get("taskId") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.tasks.cannotVerifyTaskStatus");
    redirect(`${returnTo.startsWith("/") ? returnTo.split("?")[0] : "/admin/board"}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/supervisor");
  revalidatePath("/admin");
  revalidatePath("/admin/board");
  revalidatePath("/admin/tasks");
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/board");
}
