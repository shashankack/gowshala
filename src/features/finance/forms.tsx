"use client";

import { useActionState, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  createExpenseAction,
  createExpenseCategoryAction,
  createExpensePresetAction,
  createRequestAction,
  decideExpenseAction,
  decideRequestAction,
  setExpenseCustomAllowedAction,
  toggleExpenseCategoryAction,
  toggleExpensePresetAction,
  type FormState,
} from "@/features/finance/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

type PresetOption = {
  id: string;
  name: string;
  description: string;
  amount: number;
  categoryName: string;
};

export function CreateExpenseForm({
  categories,
  presets,
  defaultDate,
  customAllowed,
}: {
  categories: { id: string; name: string }[];
  presets: PresetOption[];
  defaultDate: string;
  customAllowed: boolean;
}) {
  const t = useT();
  const [state, action, pending] = useActionState(createExpenseAction, initial);
  const [presetId, setPresetId] = useState("");
  const selected = useMemo(
    () => presets.find((p) => p.id === presetId) ?? null,
    [presets, presetId],
  );

  if (!customAllowed) {
    const effectivePresetId = presetId || presets[0]?.id || "";
    const effectiveSelected = presets.find((p) => p.id === effectivePresetId) ?? null;
    return (
      <form action={action} className="grid gap-3">
        <div className="space-y-2">
          <Label htmlFor="expense-preset">{t("forms.finance.presetLabel")}</Label>
          <Select
            id="expense-preset"
            name="presetId"
            required
            value={effectivePresetId}
            onChange={(e) => setPresetId(e.target.value)}
          >
            <option value="" disabled>
              {t("forms.finance.presetPlaceholder")}
            </option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · ₹{p.amount.toFixed(0)} · {p.categoryName}
              </option>
            ))}
          </Select>
        </div>
        {effectiveSelected ? (
          <p className="text-sm text-muted-foreground">
            {effectiveSelected.description} · ₹{effectiveSelected.amount.toFixed(2)}
          </p>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="expense-date">{t("forms.finance.dateLabel")}</Label>
          <Input id="expense-date" name="expenseDate" type="date" required defaultValue={defaultDate} />
        </div>
        {presets.length === 0 ? (
          <p className="text-sm text-destructive">{t("errors.finance.noPresets")}</p>
        ) : null}
        {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-primary">{state.success}</p> : null}
        <Button type="submit" disabled={pending || presets.length === 0}>
          {pending ? t("common.saving") : t("forms.finance.submitExpense")}
        </Button>
      </form>
    );
  }

  return (
    <form action={action} className="grid gap-3">
      {presets.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="expense-preset-optional">{t("forms.finance.presetOptionalLabel")}</Label>
          <Select
            id="expense-preset-optional"
            name="presetId"
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
          >
            <option value="">{t("forms.finance.presetCustomOption")}</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · ₹{p.amount.toFixed(0)}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      {presetId ? (
        <>
          {selected ? (
            <p className="text-sm text-muted-foreground">
              {selected.description} · ₹{selected.amount.toFixed(2)}
            </p>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="expense-date">{t("forms.finance.dateLabel")}</Label>
            <Input
              id="expense-date"
              name="expenseDate"
              type="date"
              required
              defaultValue={defaultDate}
            />
          </div>
        </>
      ) : (
        <>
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
              <Input
                id="expense-date"
                name="expenseDate"
                type="date"
                required
                defaultValue={defaultDate}
              />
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
        </>
      )}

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
        <Input
          id="request-title"
          name="title"
          required
          minLength={2}
          placeholder={t("forms.finance.titlePlaceholder")}
        />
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
  presets,
  defaultDate,
  customAllowed,
}: {
  categories: { id: string; name: string }[];
  types: { id: string; name: string }[];
  presets: PresetOption[];
  defaultDate: string;
  customAllowed: boolean;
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
        <CreateExpenseForm
          categories={categories}
          presets={presets}
          defaultDate={defaultDate}
          customAllowed={customAllowed}
        />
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

export function AdminExpenseSetup({
  categories,
  presets,
  customAllowed,
}: {
  categories: { id: string; name: string; isActive: boolean; code: string }[];
  presets: {
    id: string;
    name: string;
    description: string;
    amount: number;
    isActive: boolean;
    categoryId: string;
    categoryName: string;
  }[];
  customAllowed: boolean;
}) {
  const t = useT();
  const [catState, catAction, catPending] = useActionState(createExpenseCategoryAction, initial);
  const [presetState, presetAction, presetPending] = useActionState(
    createExpensePresetAction,
    initial,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold">{t("admin.finance.setupHeading")}</p>
          <p className="text-sm text-muted-foreground">
            {customAllowed
              ? t("admin.finance.modeCustomOn")
              : t("admin.finance.modePresetOnly")}
          </p>
        </div>
        <form action={setExpenseCustomAllowedAction}>
          <input type="hidden" name="allowed" value={customAllowed ? "0" : "1"} />
          <Button type="submit" size="sm" variant="outline">
            {customAllowed
              ? t("admin.finance.switchToPresetOnly")
              : t("admin.finance.switchToCustom")}
          </Button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.finance.categoriesHeading")}
          </h3>
          <form action={catAction} className="flex flex-wrap gap-2">
            <Input
              name="name"
              required
              minLength={2}
              placeholder={t("forms.finance.categoryNamePlaceholder")}
              className="min-w-[10rem] flex-1"
            />
            <Button type="submit" size="sm" disabled={catPending}>
              {catPending ? t("common.saving") : t("admin.finance.addCategory")}
            </Button>
          </form>
          {catState.error ? <p className="text-sm text-destructive">{catState.error}</p> : null}
          {catState.success ? <p className="text-sm text-primary">{catState.success}</p> : null}
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.code}</p>
                </div>
                <form action={toggleExpenseCategoryAction}>
                  <input type="hidden" name="categoryId" value={c.id} />
                  <input type="hidden" name="isActive" value={c.isActive ? "0" : "1"} />
                  <Button type="submit" size="sm" variant="ghost">
                    {c.isActive ? t("common.deactivate") : t("common.activate")}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("admin.finance.presetsHeading")}
          </h3>
          <form action={presetAction} className="grid gap-2">
            <Select name="categoryId" required defaultValue="">
              <option value="" disabled>
                {t("forms.finance.categoryPlaceholder")}
              </option>
              {categories
                .filter((c) => c.isActive)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
            <Input
              name="name"
              required
              minLength={2}
              placeholder={t("forms.finance.presetNamePlaceholder")}
            />
            <Input
              name="description"
              required
              minLength={3}
              placeholder={t("forms.finance.expenseDescPlaceholder")}
            />
            <Input
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              placeholder={t("forms.finance.amountPlaceholder")}
            />
            <Button type="submit" size="sm" disabled={presetPending}>
              {presetPending ? t("common.saving") : t("admin.finance.addPreset")}
            </Button>
          </form>
          {presetState.error ? (
            <p className="text-sm text-destructive">{presetState.error}</p>
          ) : null}
          {presetState.success ? (
            <p className="text-sm text-primary">{presetState.success}</p>
          ) : null}
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
            {presets.length === 0 ? (
              <li className="px-3 py-3 text-sm text-muted-foreground">
                {t("admin.finance.emptyPresets")}
              </li>
            ) : (
              presets.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">
                      {p.name} · ₹{p.amount.toFixed(0)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.categoryName} · {p.description}
                    </p>
                  </div>
                  <form action={toggleExpensePresetAction}>
                    <input type="hidden" name="presetId" value={p.id} />
                    <input type="hidden" name="isActive" value={p.isActive ? "0" : "1"} />
                    <Button type="submit" size="sm" variant="ghost">
                      {p.isActive ? t("common.deactivate") : t("common.activate")}
                    </Button>
                  </form>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
