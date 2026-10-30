"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isMedicalKind, isProblemType } from "@/lib/constants/worker";
import { requireAnyPermission, requirePermission, userHasPermission } from "@/server/permissions/check";
import { completeTask, startTask } from "@/server/tasks/service";
import {
  addMedicalRecord,
  logCowMilk,
  reportProblem,
  resolveMedicalRecord,
  resolveProblem,
  saveTaskNote,
} from "@/server/worker/service";

function errorKey(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  return message.startsWith("errors.") || message === "Forbidden" ? message : fallback;
}

async function readPhoto(formData: FormData) {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;
  return { bytes: await file.arrayBuffer(), contentType: file.type || "image/jpeg" };
}

export async function ensureTaskStartedAction(taskId: string) {
  const user = await requirePermission("task.start");
  try {
    await startTask(taskId, user.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!message.includes("Cannot start")) throw error;
  }
  revalidatePath(`/employee/task/${taskId}`);
}

export async function completeWorkerTaskAction(formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  let user;
  try {
    user = await requirePermission("task.complete");
  } catch {
    redirect("/login");
  }
  try {
    await completeTask(taskId, user.id);
  } catch (error) {
    const key = errorKey(error, "errors.proof.requiredBeforeComplete");
    redirect(`/employee/task/${taskId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/today");
  revalidatePath("/employee/tasks");
  revalidatePath("/employee/history");
  redirect("/employee/today");
}

export async function saveTaskNoteAction(formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  const user = await requirePermission("task.complete");
  try {
    await saveTaskNote(taskId, user.id, String(formData.get("body") ?? ""));
  } catch (error) {
    const key = errorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/task/${taskId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/task/${taskId}`);
}

export async function logCowMilkAction(formData: FormData) {
  const cowId = String(formData.get("cowId") ?? "");
  const user = await requirePermission("milk.create");
  const litres = Number(formData.get("litres"));
  try {
    await logCowMilk({ cowId, userId: user.id, litres, notes: String(formData.get("notes") ?? "") });
  } catch (error) {
    const key = errorKey(error, "errors.milk.failedSaveEntry");
    redirect(`/employee/cows/${cowId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/cows/${cowId}`);
  revalidatePath("/employee/milk");
  redirect(`/employee/cows/${cowId}?saved=milk`);
}

export async function addMedicalAction(formData: FormData) {
  const cowId = String(formData.get("cowId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const user = await requireAnyPermission(["task.complete", "cow.update", "task.verify"]);
  if (!isMedicalKind(kind)) {
    redirect(`/employee/cows/${cowId}?error=errors.worker.notFound`);
  }
  try {
    await addMedicalRecord({
      cowId,
      userId: user.id,
      kind,
      note: String(formData.get("note") ?? ""),
      photo: await readPhoto(formData),
    });
  } catch (error) {
    const key = errorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/cows/${cowId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/cows/${cowId}`);
  redirect(`/employee/cows/${cowId}?saved=health`);
}

export async function resolveMedicalAction(formData: FormData) {
  const recordId = String(formData.get("recordId") ?? "");
  const cowId = String(formData.get("cowId") ?? "");
  const user = await requireAnyPermission(["task.complete", "cow.update", "task.verify"]);
  await resolveMedicalRecord(recordId, user.id);
  revalidatePath(`/employee/cows/${cowId}`);
  revalidatePath("/admin/problems");
}

export async function reportProblemAction(formData: FormData) {
  const user = await requirePermission("task.complete");
  const type = String(formData.get("type") ?? "");
  if (!isProblemType(type)) {
    redirect("/employee/problems?error=errors.worker.notFound");
  }
  try {
    const cowId = String(formData.get("cowId") ?? "");
    await reportProblem({
      userId: user.id,
      type,
      locationText: String(formData.get("location") ?? ""),
      note: String(formData.get("note") ?? ""),
      cowId: cowId || undefined,
      photo: await readPhoto(formData),
    });
    if (type === "health" && cowId) {
      await addMedicalRecord({
        cowId,
        userId: user.id,
        kind: "issue",
        note: String(formData.get("note") ?? formData.get("location") ?? type),
      });
    }
  } catch (error) {
    const key = errorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/problems?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/problems");
  revalidatePath("/admin/problems");
  revalidatePath("/admin");
  revalidatePath("/supervisor/problems");
  redirect("/employee/problems?saved=1");
}

export async function reportEmergencyAction(formData: FormData) {
  const cowId = String(formData.get("cowId") ?? "");
  const user = await requireAnyPermission(["task.complete", "cow.update"]);
  const note = String(formData.get("note") ?? "").trim();
  if (!note) redirect(`/employee/cows/${cowId}?error=errors.worker.noteRequired`);
  try {
    await reportProblem({
      userId: user.id,
      type: "health",
      cowId,
      note,
      locationText: "Emergency",
    });
    await addMedicalRecord({ cowId, userId: user.id, kind: "emergency", note });
  } catch (error) {
    const key = errorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/cows/${cowId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/cows/${cowId}`);
  revalidatePath("/employee/problems");
  revalidatePath("/supervisor/problems");
  redirect(`/employee/cows/${cowId}?saved=emergency`);
}

export async function resolveProblemAction(formData: FormData) {
  const problemId = String(formData.get("problemId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "/employee/problems");
  const user = await requireAnyPermission(["task.complete", "task.verify"]);
  const allowAny = await userHasPermission(user.id, "task.verify");
  try {
    await resolveProblem(problemId, user.id, allowAny);
  } catch (error) {
    const key = errorKey(error, "errors.worker.notFound");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/problems");
  revalidatePath("/admin/problems");
  revalidatePath("/admin");
  revalidatePath("/supervisor/problems");
  redirect(returnTo);
}
