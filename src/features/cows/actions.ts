"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import {
  addCowToGroup,
  changeCowTag,
  createCow,
  createCowGroup,
  updateCow,
} from "@/server/cows/service";

export type FormState = { error?: string; success?: string };

function translateActionError(message: string, fallbackKey: string, t: (key: string) => string) {
  if (message.startsWith("errors.") || message.startsWith("success.")) return t(message);
  return t(fallbackKey);
}

export async function createCowAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslator();
  let user;
  try {
    user = await requirePermission("cow.create");
  } catch {
    redirect("/login");
  }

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
    await createCow({ ...parsed.data, actorId: user.id });
    revalidatePath("/admin/cows");
    return { success: t("success.cowCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.cow.failedCreateCow", t) };
  }
}

export async function changeTagAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslator();
  let user;
  try {
    user = await requirePermission("cow.update");
  } catch {
    redirect("/login");
  }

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
    await changeCowTag(parsed.data.cowId, parsed.data.tagNumber, parsed.data.notes, user.id);
    revalidatePath("/admin/cows");
    return { success: t("success.tagUpdated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.cow.failedChangeTag", t) };
  }
}

export async function archiveCowAction(formData: FormData) {
  try {
    await requirePermission("cow.archive");
  } catch {
    redirect("/login");
  }
  const id = String(formData.get("id") ?? "");
  await updateCow(id, { status: "ARCHIVED" });
  redirect("/admin/cows");
}

export async function createGroupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslator();
  try {
    await requirePermission("cow.create");
  } catch {
    redirect("/login");
  }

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
    await createCowGroup(parsed.data);
    revalidatePath("/admin/cows");
    return { success: t("success.groupCreated") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { error: translateActionError(message, "errors.cow.failedCreateGroup", t) };
  }
}

export async function assignCowToGroupAction(formData: FormData) {
  try {
    await requirePermission("cow.update");
  } catch {
    redirect("/login");
  }
  const groupId = String(formData.get("groupId") ?? "");
  const cowId = String(formData.get("cowId") ?? "");
  await addCowToGroup(groupId, cowId);
  redirect("/admin/cows");
}
