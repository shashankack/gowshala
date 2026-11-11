"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import {
  createCategoryAction,
  createTemplateAction,
  updateCategoryAction,
  updateTemplateAction,
  type FormState,
} from "@/features/tasks/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CategoryForm({
  category,
  onSuccess,
}: {
  category?: { id: string; name: string; code: string };
  onSuccess?: () => void;
}) {
  const t = useT();
  const isEdit = Boolean(category);
  const [state, action, pending] = useActionState(
    isEdit ? updateCategoryAction : createCategoryAction,
    initial,
  );

  useEffect(() => {
    if (state.success && !pending) onSuccess?.();
    // Close after the action fully settles so the form isn't torn down mid-transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success, pending]);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {category ? <input type="hidden" name="categoryId" value={category.id} /> : null}
      <div className="space-y-2">
        <Label htmlFor="cat-name">{t("forms.tasks.categoryNameLabel")}</Label>
        <Input
          id="cat-name"
          name="name"
          required
          defaultValue={category?.name}
          placeholder={t("forms.tasks.categoryNamePlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cat-code">{t("forms.tasks.categoryCodeLabel")}</Label>
        <Input
          id="cat-code"
          name="code"
          required
          defaultValue={category?.code}
          placeholder={t("forms.tasks.categoryCodePlaceholder")}
        />
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending
          ? t("common.saving")
          : isEdit
            ? t("forms.tasks.submitUpdateCategory")
            : t("forms.tasks.submitAddCategory")}
      </Button>
    </form>
  );
}

export function CreateCategoryForm({ onSuccess }: { onSuccess?: () => void }) {
  return <CategoryForm onSuccess={onSuccess} />;
}

export type TemplateFormValues = {
  id?: string;
  name: string;
  categoryId: string;
  instructions: string | null;
  assigneeId: string | null;
  proofType: string;
  scheduleType: string;
  windowStart: string;
  windowEnd: string;
  intervalDays: number | null;
  weekdays: number[];
  graceMinutes: number;
  horizonWeeks: number;
};

export function TemplateForm({
  categories,
  employees,
  template,
  onSuccess,
}: {
  categories: { id: string; name: string }[];
  employees: { userId: string; displayName: string; employeeCode: string }[];
  template?: TemplateFormValues;
  onSuccess?: () => void;
}) {
  const t = useT();
  const isEdit = Boolean(template?.id);
  const [state, action, pending] = useActionState(
    isEdit ? updateTemplateAction : createTemplateAction,
    initial,
  );

  useEffect(() => {
    if (state.success && !pending) onSuccess?.();
    // Close after the action fully settles so the form isn't torn down mid-transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success, pending]);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {template?.id ? <input type="hidden" name="templateId" value={template.id} /> : null}
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="tpl-name">{t("forms.tasks.templateNameLabel")}</Label>
        <Input
          id="tpl-name"
          name="name"
          required
          defaultValue={template?.name}
          placeholder={t("forms.tasks.templateNamePlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryId">{t("forms.tasks.categoryPickLabel")}</Label>
        <Select
          id="categoryId"
          name="categoryId"
          required
          defaultValue={template?.categoryId ?? ""}
        >
          <option value="" disabled>
            {t("forms.tasks.categoryPickPlaceholder")}
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="assigneeId">{t("forms.tasks.assigneeLabel")}</Label>
        <Select
          id="assigneeId"
          name="assigneeId"
          required
          defaultValue={template?.assigneeId ?? ""}
        >
          <option value="" disabled>
            {t("forms.tasks.assigneePlaceholder")}
          </option>
          {employees.map((e) => (
            <option key={e.userId} value={e.userId}>
              {t("forms.tasks.assigneeOption", {
                employeeCode: e.employeeCode,
                displayName: e.displayName,
              })}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="instructions">{t("forms.tasks.instructionsOptionalLabel")}</Label>
        <Input
          id="instructions"
          name="instructions"
          defaultValue={template?.instructions ?? ""}
          placeholder={t("forms.tasks.instructionsPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="scheduleType">{t("forms.tasks.scheduleLabel")}</Label>
        <Select
          id="scheduleType"
          name="scheduleType"
          defaultValue={template?.scheduleType ?? "DAILY"}
        >
          <option value="DAILY">{t("forms.tasks.scheduleDaily")}</option>
          <option value="EVERY_N_DAYS">{t("forms.tasks.scheduleEveryNDays")}</option>
          <option value="WEEKDAYS">{t("forms.tasks.scheduleWeekdays")}</option>
          <option value="ONE_TIME">{t("forms.tasks.scheduleOneTime")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="proofType">{t("forms.tasks.proofLabel")}</Label>
        <Select id="proofType" name="proofType" defaultValue={template?.proofType ?? "NONE"}>
          <option value="NONE">{t("forms.tasks.proofNone")}</option>
          <option value="VIDEO">{t("forms.tasks.proofVideo")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowStart">{t("forms.tasks.windowStartLabel")}</Label>
        <Input
          id="windowStart"
          name="windowStart"
          type="time"
          required
          defaultValue={template?.windowStart ?? "07:00"}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowEnd">{t("forms.tasks.windowEndLabel")}</Label>
        <Input
          id="windowEnd"
          name="windowEnd"
          type="time"
          required
          defaultValue={template?.windowEnd ?? "08:00"}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="intervalDays">{t("forms.tasks.intervalDaysLabel")}</Label>
        <Input
          id="intervalDays"
          name="intervalDays"
          type="number"
          min={1}
          defaultValue={template?.intervalDays ?? undefined}
          placeholder={t("forms.tasks.intervalDaysPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="weekdays">{t("forms.tasks.weekdaysLabel")}</Label>
        <Input
          id="weekdays"
          name="weekdays"
          defaultValue={template?.weekdays?.length ? template.weekdays.join(",") : ""}
          placeholder={t("forms.tasks.weekdaysPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="graceMinutes">{t("forms.tasks.graceMinutesLabel")}</Label>
        <Input
          id="graceMinutes"
          name="graceMinutes"
          type="number"
          min={0}
          defaultValue={template?.graceMinutes ?? 15}
          placeholder={t("forms.tasks.graceMinutesPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="horizonWeeks">{t("forms.tasks.horizonWeeksLabel")}</Label>
        <Input
          id="horizonWeeks"
          name="horizonWeeks"
          type="number"
          min={1}
          max={8}
          required
          defaultValue={template?.horizonWeeks ?? 1}
          placeholder={t("forms.tasks.horizonWeeksPlaceholder")}
        />
        <p className="text-xs text-muted-foreground">{t("forms.tasks.horizonWeeksHint")}</p>
      </div>
      {isEdit ? (
        <p className="text-xs text-muted-foreground sm:col-span-2">
          {t("admin.tasks.editTemplateHint")}
        </p>
      ) : null}
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending
          ? t("common.saving")
          : isEdit
            ? t("forms.tasks.submitUpdateTemplate")
            : t("forms.tasks.submitCreateTemplate")}
      </Button>
    </form>
  );
}

export function CreateTemplateForm({
  categories,
  employees,
  onSuccess,
}: {
  categories: { id: string; name: string }[];
  employees: { userId: string; displayName: string; employeeCode: string }[];
  onSuccess?: () => void;
}) {
  return (
    <TemplateForm categories={categories} employees={employees} onSuccess={onSuccess} />
  );
}
