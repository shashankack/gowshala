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

export async function createCowAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslator();

  const ageRaw = formData.get("approximateAgeYears");
  const parsed = z
    .object({
      internalCode: z.string().min(1),
      name: z.string().min(1),
      tagNumber: z.string().optional(),
      breed: z.string().optional(),
      gender: z.enum(["FEMALE", "MALE"]).default("FEMALE"),
      locationId: z.string().optional(),
      groupId: z.string().optional(),
      lactationStatus: z.string().optional(),
      pregnancyStatus: z.string().optional(),
      notes: z.string().optional(),
      approximateAgeYears: z.number().int().positive().optional(),
    })
    .safeParse({
      internalCode: formData.get("internalCode"),
      name: formData.get("name"),
      tagNumber: formData.get("tagNumber") || undefined,
      breed: formData.get("breed") || undefined,
      gender: formData.get("gender") || "FEMALE",
      locationId: formData.get("locationId") || undefined,
      groupId: formData.get("groupId") || undefined,
      lactationStatus: formData.get("lactationStatus") || undefined,
      pregnancyStatus: formData.get("pregnancyStatus") || undefined,
      notes: formData.get("notes") || undefined,
      approximateAgeYears: ageRaw ? Number(ageRaw) : undefined,
    });

  if (!parsed.success) return { error: t("errors.cow.internalCodeAndNameRequired") };

  try {
    await apiPost("/api/v1/cows", { action: "create", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.cow.failedCreateCow", t),
    };
  }
  revalidatePath("/admin/cows");
  return { success: t("success.cowCreated") };
}

export async function changeTagAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslator();

  const parsed = z
    .object({
      cowId: z.string().min(1),
      tagNumber: z.string().min(1),
      notes: z.string().optional(),
    })
    .safeParse({
      cowId: formData.get("cowId"),
      tagNumber: formData.get("tagNumber"),
      notes: formData.get("notes") || undefined,
    });

  if (!parsed.success) return { error: t("errors.cow.cowAndTagRequired") };

  try {
    await apiPost("/api/v1/cows", {
      action: "changeTag",
      cowId: parsed.data.cowId,
      newTagNumber: parsed.data.tagNumber,
      notes: parsed.data.notes,
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.cow.failedChangeTag", t),
    };
  }
  revalidatePath("/admin/cows");
  return { success: t("success.tagUpdated") };
}

export async function archiveCowAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await apiPost("/api/v1/cows", { action: "archive", id });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  redirect("/admin/cows");
}

export async function createGroupAction(_prev: FormState, formData: FormData): Promise<FormState> {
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

  if (!parsed.success) return { error: t("errors.cow.groupNameRequired") };

  try {
    await apiPost("/api/v1/cows", { action: "createGroup", ...parsed.data });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    return {
      error: translateActionError(apiErrorMessage(error), "errors.cow.failedCreateGroup", t),
    };
  }
  revalidatePath("/admin/cows");
  return { success: t("success.groupCreated") };
}

export async function assignCowToGroupAction(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const cowId = String(formData.get("cowId") ?? "");
  try {
    await apiPost("/api/v1/cows", { action: "assignGroup", groupId, cowId });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  redirect("/admin/cows");
}
