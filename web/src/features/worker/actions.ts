"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { apiPost } from "@/lib/api/client";
import { apiErrorKey, isAuthError } from "@/lib/api/errors";
import { isMedicalKind, isProblemType } from "@/lib/constants/worker";

// NOTE: The Worker JSON API (/api/v1/worker) does not accept photo uploads on
// medical/problem actions; any `photo` form field is ignored here. Photo and
// proof uploads go through the dedicated /api/v1/media and /api/v1/proofs routes.

export async function ensureTaskStartedAction(taskId: string) {
  try {
    await apiPost("/api/v1/worker", { action: "startTask", taskId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidatePath(`/employee/task/${taskId}`);
}

export async function completeWorkerTaskAction(formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  try {
    await apiPost("/api/v1/worker", { action: "completeTask", taskId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.proof.requiredBeforeComplete");
    redirect(`/employee/task/${taskId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/today");
  revalidatePath("/employee/tasks");
  revalidatePath("/employee/history");
  redirect("/employee/today?done=1");
}

export async function saveTaskNoteAction(formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  const quantity = String(formData.get("quantity") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const text = String(formData.get("body") ?? "").trim();
  const measured = quantity ? `${quantity}${unit ? ` ${unit}` : ""}` : "";
  const body = [measured, text].filter(Boolean).join("\n");
  try {
    await apiPost("/api/v1/worker", {
      action: "saveNote",
      taskId,
      body,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/task/${taskId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/task/${taskId}`);
}

export async function logCowMilkAction(formData: FormData) {
  const cowId = String(formData.get("cowId") ?? "");
  const litres = Number(formData.get("litres"));
  try {
    await apiPost("/api/v1/worker", {
      action: "logMilk",
      cowId,
      litres,
      notes: String(formData.get("notes") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.milk.failedSaveEntry");
    redirect(`/employee/cows/${cowId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/cows/${cowId}`);
  revalidatePath("/employee/milk");
  redirect(`/employee/cows/${cowId}?saved=milk`);
}

export async function addMedicalAction(formData: FormData) {
  const cowId = String(formData.get("cowId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (!isMedicalKind(kind)) {
    redirect(`/employee/cows/${cowId}?error=errors.worker.notFound`);
  }
  try {
    await apiPost("/api/v1/worker", {
      action: "addMedical",
      cowId,
      kind,
      note: String(formData.get("note") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.worker.noteRequired");
    redirect(`/employee/cows/${cowId}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath(`/employee/cows/${cowId}`);
  redirect(`/employee/cows/${cowId}?saved=health`);
}

export async function resolveMedicalAction(formData: FormData) {
  const recordId = String(formData.get("recordId") ?? "");
  const cowId = String(formData.get("cowId") ?? "");
  try {
    await apiPost("/api/v1/worker", { action: "resolveMedical", recordId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  revalidatePath(`/employee/cows/${cowId}`);
  revalidatePath("/admin/problems");
}

export async function reportProblemAction(formData: FormData) {
  const type = String(formData.get("type") ?? "");
  if (!isProblemType(type)) {
    redirect("/employee/problems?error=errors.worker.notFound");
  }
  try {
    const cowId = String(formData.get("cowId") ?? "");
    await apiPost("/api/v1/worker", {
      action: "reportProblem",
      type,
      locationText: String(formData.get("location") ?? ""),
      note: String(formData.get("note") ?? ""),
      cowId: cowId || undefined,
    });
    if (type === "health" && cowId) {
      await apiPost("/api/v1/worker", {
        action: "addMedical",
        cowId,
        kind: "issue",
        note: String(formData.get("note") ?? formData.get("location") ?? type),
      });
    }
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.worker.noteRequired");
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
  const note = String(formData.get("note") ?? "").trim();
  if (!note) redirect(`/employee/cows/${cowId}?error=errors.worker.noteRequired`);
  try {
    await apiPost("/api/v1/worker", {
      action: "reportProblem",
      type: "health",
      cowId,
      note,
      locationText: "Emergency",
    });
    await apiPost("/api/v1/worker", {
      action: "addMedical",
      cowId,
      kind: "emergency",
      note,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.worker.noteRequired");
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
  try {
    await apiPost("/api/v1/worker", { action: "resolveProblem", problemId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    const key = apiErrorKey(error, "errors.worker.notFound");
    redirect(`${returnTo}?error=${encodeURIComponent(key)}`);
  }
  revalidatePath("/employee/problems");
  revalidatePath("/admin/problems");
  revalidatePath("/admin");
  revalidatePath("/supervisor/problems");
  redirect(returnTo);
}
