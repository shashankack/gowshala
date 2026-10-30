"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireOwner } from "@/server/permissions/check";
import {
  assignAdHocTask,
  deleteFodderItem,
  recordLedgerPayment,
  recordLedgerSale,
  recordOwnerExpense,
  setMilkRate,
  upsertFodderItem,
} from "@/server/owner/service";

function errorKey(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  return message.startsWith("errors.") ? message : fallback;
}

function refreshOwner() {
  revalidatePath("/admin");
  revalidatePath("/admin/board");
  revalidatePath("/admin/assign");
  revalidatePath("/admin/ledger");
  revalidatePath("/admin/fodder");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/stories");
  revalidatePath("/admin/activity");
}

export async function assignTaskAction(formData: FormData) {
  const user = await requireOwner();
  try {
    await assignAdHocTask({
      name: String(formData.get("name") ?? ""),
      category: String(formData.get("category") ?? "general"),
      workerId: String(formData.get("workerId") ?? "") || undefined,
      cowId: String(formData.get("cowId") ?? "") || undefined,
      date: String(formData.get("date") ?? ""),
      time: String(formData.get("time") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
  } catch (error) {
    redirect(`/admin/assign?error=${encodeURIComponent(errorKey(error, "errors.tasks.failedCreateTemplate"))}`);
  }
  void user;
  refreshOwner();
  redirect("/admin/assign?saved=1");
}

export async function addOwnerExpenseAction(formData: FormData) {
  const user = await requireOwner();
  try {
    await recordOwnerExpense({
      userId: user.id,
      amount: Number(formData.get("amount")),
      description: String(formData.get("description") ?? ""),
    });
  } catch (error) {
    redirect(`/admin/numbers?error=${encodeURIComponent(errorKey(error, "errors.finance.failedCreateExpense"))}`);
  }
  refreshOwner();
  redirect("/admin/numbers?saved=1");
}

export async function saveMilkRateAction(formData: FormData) {
  await requireOwner();
  try {
    await setMilkRate(Number(formData.get("rate")));
  } catch (error) {
    redirect(`/admin/settings?error=${encodeURIComponent(errorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/settings?saved=1");
}

export async function saveFodderAction(formData: FormData) {
  await requireOwner();
  try {
    await upsertFodderItem({
      id: String(formData.get("id") ?? "") || undefined,
      name: String(formData.get("name") ?? ""),
      quantity: Number(formData.get("quantity")),
      unit: String(formData.get("unit") ?? "kg"),
      daysLeft: Number(formData.get("daysLeft")),
    });
  } catch (error) {
    redirect(`/admin/fodder?error=${encodeURIComponent(errorKey(error, "errors.worker.noteRequired"))}`);
  }
  refreshOwner();
  redirect("/admin/fodder?saved=1");
}

export async function removeFodderAction(formData: FormData) {
  await requireOwner();
  await deleteFodderItem(String(formData.get("id") ?? ""));
  refreshOwner();
  redirect("/admin/fodder");
}

export async function recordSaleAction(formData: FormData) {
  const user = await requireOwner();
  try {
    await recordLedgerSale({
      userId: user.id,
      buyerName: String(formData.get("buyer") ?? ""),
      litres: Number(formData.get("litres")),
      rate: Number(formData.get("rate")),
    });
  } catch (error) {
    redirect(`/admin/ledger?error=${encodeURIComponent(errorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/ledger?saved=sale");
}

export async function recordPaymentAction(formData: FormData) {
  const user = await requireOwner();
  try {
    await recordLedgerPayment({
      userId: user.id,
      buyerName: String(formData.get("buyer") ?? ""),
      amount: Number(formData.get("amount")),
    });
  } catch (error) {
    redirect(`/admin/ledger?error=${encodeURIComponent(errorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/ledger?saved=payment");
}
