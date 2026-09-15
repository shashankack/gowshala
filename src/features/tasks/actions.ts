"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requirePermission } from "@/server/permissions/check";
import {
  completeTask,
  createCategory,
  createTemplate,
  generateTasks,
  startTask,
} from "@/server/tasks/service";

export type FormState = { error?: string; success?: string };

export async function createCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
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

  if (!parsed.success) return { error: "Name and code are required." };

  try {
    await createCategory(parsed.data);
    revalidatePath("/admin/tasks");
    return { success: "Category created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to create category" };
  }
}

export async function createTemplateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requirePermission("task_template.create");
  } catch {
    redirect("/login");
  }

  const weekdaysRaw = String(formData.get("weekdays") ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => !Number.isNaN(n));

  const parsed = z
    .object({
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
    })
    .safeParse({
      name: formData.get("name"),
      categoryId: formData.get("categoryId"),
      instructions: formData.get("instructions") || undefined,
      assigneeId: formData.get("assigneeId"),
      proofType: formData.get("proofType") || "NONE",
      scheduleType: formData.get("scheduleType"),
      windowStart: formData.get("windowStart"),
      windowEnd: formData.get("windowEnd"),
      intervalDays: formData.get("intervalDays")
        ? Number(formData.get("intervalDays"))
        : undefined,
      weekdays: weekdaysRaw.length ? weekdaysRaw : undefined,
      graceMinutes: formData.get("graceMinutes")
        ? Number(formData.get("graceMinutes"))
        : 15,
    });

  if (!parsed.success) {
    return { error: "Fill name, category, assignee, schedule, and time window." };
  }

  try {
    await createTemplate({
      ...parsed.data,
      assigneeType: "USER",
      scopeType: "GENERAL",
    });
    revalidatePath("/admin/tasks");
    return { success: "Task template created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Failed to create template" };
  }
}

export async function generateTasksAction() {
  try {
    await requirePermission("task_template.create");
  } catch {
    redirect("/login");
  }
  const result = await generateTasks({ daysAhead: 7 });
  revalidatePath("/admin/tasks");
  revalidatePath("/employee/today");
  redirect(`/admin/tasks?generated=${result.created}`);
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
  await completeTask(String(formData.get("taskId") ?? ""), user.id);
  revalidatePath("/employee/today");
  redirect("/employee/today");
}
