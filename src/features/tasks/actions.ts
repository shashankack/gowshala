"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  completeTask,
  createCategory,
  createTemplate,
  deleteCategory,
  deleteTaskInstance,
  deleteTemplate,
  setTemplateActive,
  startTask,
  updateCategory,
  updateTemplate,
  verifyTask,
} from "@/server/tasks/service";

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

export async function createCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("task_category.manage");
  } catch {
    redirect("/login");
  }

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
    await createCategory(parsed.data);
    revalidatePath("/admin/tasks");
    return { success: t("success.categoryCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.tasks.failedCreateCategory", t) };
  }
}

export async function createTemplateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("task_template.create");
  } catch {
    redirect("/login");
  }

  const parsed = parseTemplateForm(formData);
  if (!parsed.success) {
    return { error: t("errors.tasks.templateFieldsRequired") };
  }

  try {
    await createTemplate({
      ...parsed.data,
      assigneeType: "USER",
      scopeType: "GENERAL",
    });
    revalidatePath("/admin/tasks");
    revalidatePath("/employee/today");
    revalidatePath("/supervisor");
    return { success: t("success.taskTemplateCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.tasks.failedCreateTemplate", t) };
  }
}

export async function updateCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("task_category.manage");
  } catch {
    redirect("/login");
  }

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
    await updateCategory({
      id: parsed.data.categoryId,
      name: parsed.data.name,
      code: parsed.data.code,
    });
    revalidatePath("/admin/tasks");
    return { success: t("success.categoryUpdated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.tasks.failedUpdateCategory", t) };
  }
}

export async function updateTemplateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("task_template.update");
  } catch {
    redirect("/login");
  }

  const templateId = String(formData.get("templateId") ?? "");
  if (!templateId) return { error: t("errors.tasks.templateNotFound") };

  const parsed = parseTemplateForm(formData);
  if (!parsed.success) {
    return { error: t("errors.tasks.templateFieldsRequired") };
  }

  try {
    await updateTemplate(templateId, {
      ...parsed.data,
      assigneeType: "USER",
      scopeType: "GENERAL",
    });
    revalidatePath("/admin/tasks");
    revalidatePath("/employee/today");
    revalidatePath("/supervisor");
    return { success: t("success.taskTemplateUpdated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.tasks.failedUpdateTemplate", t) };
  }
}

export async function setTemplateActiveAction(formData: FormData) {
  try {
    await requirePermission("task_template.update");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("templateId") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "1";
  if (!id) redirect("/admin/tasks?error=errors.tasks.templateNotFound");
  try {
    await setTemplateActive(id, isActive);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.tasks.failedUpdateTemplate";
    const key = message.startsWith("errors.") ? message : "errors.tasks.failedUpdateTemplate";
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  revalidatePath("/supervisor");
  redirect(`/admin/tasks?activated=${isActive ? "1" : "0"}`);
}

export async function deleteCategoryAction(formData: FormData) {
  try {
    await requirePermission("task_category.manage");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("categoryId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.categoryNotFound");
  try {
    await deleteCategory(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.tasks.failedDeleteCategory";
    const key = message.startsWith("errors.") ? message : "errors.tasks.failedDeleteCategory";
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  revalidatePath("/supervisor");
  redirect("/admin/tasks?deleted=category");
}

export async function deleteTemplateAction(formData: FormData) {
  try {
    await requirePermission("task_template.archive");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("templateId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.templateNotFound");
  try {
    await deleteTemplate(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.tasks.failedDeleteTemplate";
    const key = message.startsWith("errors.") ? message : "errors.tasks.failedDeleteTemplate";
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  revalidatePath("/supervisor");
  redirect("/admin/tasks?deleted=template");
}

export async function deleteTaskInstanceAction(formData: FormData) {
  try {
    await requirePermission("task_template.archive");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("taskId") ?? "");
  if (!id) redirect("/admin/tasks?error=errors.tasks.taskNotFound");
  try {
    await deleteTaskInstance(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.tasks.failedDeleteTask";
    const key = message.startsWith("errors.") ? message : "errors.tasks.failedDeleteTask";
    redirect(`/admin/tasks?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  revalidatePath("/supervisor");
  redirect("/admin/tasks?deleted=task");
}

export async function startTaskAction(formData: FormData) {
  let user;
  try {
    user = await requirePermission("task.start");
  } catch {
    redirect("/login");
  }
  await startTask(String(formData.get("taskId") ?? ""), user.id);
  revalidatePath("/employee/today");
  redirect("/employee/today");
}

export async function completeTaskAction(formData: FormData) {
  let user;
  try {
    user = await requirePermission("task.complete");
  } catch {
    redirect("/login");
  }
  try {
    await completeTask(String(formData.get("taskId") ?? ""), user.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.proof.requiredBeforeComplete";
    const key = message.startsWith("errors.") ? message : "errors.proof.requiredBeforeComplete";
    redirect(`/employee/today?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/today");
  redirect("/employee/today");
}

export async function verifyTaskAction(formData: FormData) {
  let user;
  try {
    user = await requirePermission("task.verify");
  } catch {
    redirect("/login");
  }
  try {
    await verifyTask(String(formData.get("taskId") ?? ""), user.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "errors.tasks.cannotVerifyTaskStatus";
    const key = message.startsWith("errors.") ? message : "errors.tasks.cannotVerifyTaskStatus";
    const returnTo = String(formData.get("returnTo") ?? "/admin/board");
    redirect(`${returnTo.startsWith("/") ? returnTo.split("?")[0] : "/admin/board"}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/supervisor");
  revalidatePath("/admin");
  revalidatePath("/admin/board");
  revalidatePath("/admin/tasks");
  const returnTo = String(formData.get("returnTo") ?? "/admin/board");
  redirect(returnTo.startsWith("/") ? returnTo : "/admin/board");
}
