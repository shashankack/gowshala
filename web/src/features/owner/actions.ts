"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { apiPost } from "@/lib/api/client";
import { apiErrorKey, isAuthError } from "@/lib/api/errors";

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
  try {
    await apiPost("/api/v1/owner", {
      action: "assignTask",
      name: String(formData.get("name") ?? ""),
      category: String(formData.get("category") ?? "general"),
      workerId: String(formData.get("workerId") ?? "") || undefined,
      cowId: String(formData.get("cowId") ?? "") || undefined,
      date: String(formData.get("date") ?? ""),
      time: String(formData.get("time") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/assign?error=${encodeURIComponent(apiErrorKey(error, "errors.tasks.failedCreateTemplate"))}`);
  }
  refreshOwner();
  redirect("/admin/assign?saved=1");
}

export async function addOwnerExpenseAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "addExpense",
      amount: Number(formData.get("amount")),
      description: String(formData.get("description") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/numbers?error=${encodeURIComponent(apiErrorKey(error, "errors.finance.failedCreateExpense"))}`);
  }
  refreshOwner();
  redirect("/admin/numbers?saved=1");
}

export async function saveMilkRateAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "setMilkRate",
      rate: Number(formData.get("rate")),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/settings?error=${encodeURIComponent(apiErrorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/settings?saved=1");
}

export async function saveFodderAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "saveFodder",
      id: String(formData.get("id") ?? "") || undefined,
      name: String(formData.get("name") ?? ""),
      quantity: Number(formData.get("quantity")),
      unit: String(formData.get("unit") ?? "kg"),
      daysLeft: Number(formData.get("daysLeft")),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/fodder?error=${encodeURIComponent(apiErrorKey(error, "errors.worker.noteRequired"))}`);
  }
  refreshOwner();
  redirect("/admin/fodder?saved=1");
}

export async function removeFodderAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "removeFodder",
      id: String(formData.get("id") ?? ""),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    throw error;
  }
  refreshOwner();
  redirect("/admin/fodder");
}

export async function recordSaleAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "recordSale",
      buyerName: String(formData.get("buyer") ?? ""),
      litres: Number(formData.get("litres")),
      rate: Number(formData.get("rate")),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/ledger?error=${encodeURIComponent(apiErrorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/ledger?saved=sale");
}

export async function recordPaymentAction(formData: FormData) {
  try {
    await apiPost("/api/v1/owner", {
      action: "recordPayment",
      buyerName: String(formData.get("buyer") ?? ""),
      amount: Number(formData.get("amount")),
    });
  } catch (error) {
    if (isAuthError(error)) redirect("/login");
    redirect(`/admin/ledger?error=${encodeURIComponent(apiErrorKey(error, "errors.finance.invalidAmount"))}`);
  }
  refreshOwner();
  redirect("/admin/ledger?saved=payment");
}
