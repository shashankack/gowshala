"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  createExpenseAction,
  createRequestAction,
  decideExpenseAction,
  decideRequestAction,
  type FormState,
} from "@/features/finance/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CreateExpenseForm({
  categories,
  defaultDate,
}: {
  categories: { id: string; name: string }[];
  defaultDate: string;
}) {
  const t = useT();
  const [state, action, pending] = useActionState(createExpenseAction, initial);

  return (
    <form action={action} className="grid gap-3">
      <div className="space-y-2">
        <Label htmlFor="expense-category">{t("forms.finance.categoryLabel")}</Label>
        <Select id="expense-category" name="categoryId" required defaultValue="">
          <option value="" disabled>
            {t("forms.finance.categoryPlaceholder")}
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="expense-amount">{t("forms.finance.amountLabel")}</Label>
          <Input
            id="expense-amount"
            name="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            required
            placeholder={t("forms.finance.amountPlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expense-date">{t("forms.finance.dateLabel")}</Label>
          <Input id="expense-date" name="expenseDate" type="date" required defaultValue={defaultDate} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="expense-desc">{t("forms.finance.descriptionLabel")}</Label>
        <Input
          id="expense-desc"
          name="description"
          required
          minLength={3}
          placeholder={t("forms.finance.expenseDescPlaceholder")}
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-primary">{state.success}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.saving") : t("forms.finance.submitExpense")}
      </Button>
    </form>
  );
}

export function CreateRequestForm({
  types,
}: {
  types: { id: string; name: string }[];
}) {
  const t = useT();
  const [state, action, pending] = useActionState(createRequestAction, initial);

  return (
    <form action={action} className="grid gap-3">
      <div className="space-y-2">
        <Label htmlFor="request-type">{t("forms.finance.requestTypeLabel")}</Label>
        <Select id="request-type" name="typeId" required defaultValue="">
          <option value="" disabled>
            {t("forms.finance.requestTypePlaceholder")}
          </option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="request-title">{t("forms.finance.titleLabel")}</Label>
        <Input id="request-title" name="title" required minLength={2} placeholder={t("forms.finance.titlePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="request-desc">{t("forms.finance.descriptionLabel")}</Label>
        <Input
          id="request-desc"
          name="description"
          required
          minLength={3}
          placeholder={t("forms.finance.requestDescPlaceholder")}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="request-amount">{t("forms.finance.amountOptionalLabel")}</Label>
          <Input
            id="request-amount"
            name="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder={t("forms.finance.amountPlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="request-priority">{t("forms.finance.priorityLabel")}</Label>
          <Select id="request-priority" name="priority" defaultValue="NORMAL">
            <option value="LOW">{t("finance.priority.LOW")}</option>
            <option value="NORMAL">{t("finance.priority.NORMAL")}</option>
            <option value="HIGH">{t("finance.priority.HIGH")}</option>
          </Select>
        </div>
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-primary">{state.success}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.saving") : t("forms.finance.submitRequest")}
      </Button>
    </form>
  );
}

export function FinanceSubmitButtons({
  categories,
  types,
  defaultDate,
}: {
  categories: { id: string; name: string }[];
  types: { id: string; name: string }[];
  defaultDate: string;
}) {
  const t = useT();
  const [modal, setModal] = useState<"expense" | "request" | null>(null);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => setModal("expense")}>
          {t("finance.newExpense")}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setModal("request")}>
          {t("finance.newRequest")}
        </Button>
      </div>
      <Modal
        open={modal === "expense"}
        onClose={() => setModal(null)}
        title={t("finance.newExpense")}
        size="md"
      >
        <CreateExpenseForm categories={categories} defaultDate={defaultDate} />
      </Modal>
      <Modal
        open={modal === "request"}
        onClose={() => setModal(null)}
        title={t("finance.newRequest")}
        size="md"
      >
        <CreateRequestForm types={types} />
      </Modal>
    </>
  );
}

export function DecisionButtons({
  kind,
  id,
  returnTo = "/admin/finance",
}: {
  kind: "expense" | "request";
  id: string;
  returnTo?: string;
}) {
  const t = useT();
  const action = kind === "expense" ? decideExpenseAction : decideRequestAction;
  const idField = kind === "expense" ? "expenseId" : "requestId";

  return (
    <div className="flex flex-wrap gap-2">
      <form action={action}>
        <input type="hidden" name={idField} value={id} />
        <input type="hidden" name="decision" value="APPROVED" />
        <input type="hidden" name="returnTo" value={returnTo} />
        <Button type="submit" size="sm">
          {t("finance.approve")}
        </Button>
      </form>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name={idField} value={id} />
        <input type="hidden" name="decision" value="REJECTED" />
        <input type="hidden" name="returnTo" value={returnTo} />
        <Input
          name="note"
          placeholder={t("forms.finance.rejectNotePlaceholder")}
          className="h-9 w-40"
        />
        <Button type="submit" size="sm" variant="outline">
          {t("finance.reject")}
        </Button>
      </form>
    </div>
  );
}
