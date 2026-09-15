"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  createCategoryAction,
  createTemplateAction,
  type FormState,
} from "@/features/tasks/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CreateCategoryForm() {
  const t = useT();
  const [state, action, pending] = useActionState(createCategoryAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="cat-name">{t("forms.tasks.categoryNameLabel")}</Label>
        <Input id="cat-name" name="name" required placeholder={t("forms.tasks.categoryNamePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cat-code">{t("forms.tasks.categoryCodeLabel")}</Label>
        <Input id="cat-code" name="code" required placeholder={t("forms.tasks.categoryCodePlaceholder")} />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.tasks.submitAddCategory")}
      </Button>
    </form>
  );
}

export function CreateTemplateForm({
  categories,
  employees,
}: {
  categories: { id: string; name: string }[];
  employees: { userId: string; displayName: string; employeeCode: string }[];
}) {
  const t = useT();
  const [state, action, pending] = useActionState(createTemplateAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="tpl-name">{t("forms.tasks.templateNameLabel")}</Label>
        <Input id="tpl-name" name="name" required placeholder={t("forms.tasks.templateNamePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryId">{t("forms.tasks.categoryPickLabel")}</Label>
        <Select id="categoryId" name="categoryId" required defaultValue="">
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
        <Select id="assigneeId" name="assigneeId" required defaultValue="">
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
          placeholder={t("forms.tasks.instructionsPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="scheduleType">{t("forms.tasks.scheduleLabel")}</Label>
        <Select id="scheduleType" name="scheduleType" defaultValue="DAILY">
          <option value="DAILY">{t("forms.tasks.scheduleDaily")}</option>
          <option value="EVERY_N_DAYS">{t("forms.tasks.scheduleEveryNDays")}</option>
          <option value="WEEKDAYS">{t("forms.tasks.scheduleWeekdays")}</option>
          <option value="ONE_TIME">{t("forms.tasks.scheduleOneTime")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="proofType">{t("forms.tasks.proofLabel")}</Label>
        <Select id="proofType" name="proofType" defaultValue="NONE">
          <option value="NONE">{t("forms.tasks.proofNone")}</option>
          <option value="VIDEO">{t("forms.tasks.proofVideo")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowStart">{t("forms.tasks.windowStartLabel")}</Label>
        <Input id="windowStart" name="windowStart" type="time" required defaultValue="07:00" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="windowEnd">{t("forms.tasks.windowEndLabel")}</Label>
        <Input id="windowEnd" name="windowEnd" type="time" required defaultValue="08:00" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="intervalDays">{t("forms.tasks.intervalDaysLabel")}</Label>
        <Input
          id="intervalDays"
          name="intervalDays"
          type="number"
          min={1}
          placeholder={t("forms.tasks.intervalDaysPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="weekdays">{t("forms.tasks.weekdaysLabel")}</Label>
        <Input id="weekdays" name="weekdays" placeholder={t("forms.tasks.weekdaysPlaceholder")} />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="graceMinutes">{t("forms.tasks.graceMinutesLabel")}</Label>
        <Input
          id="graceMinutes"
          name="graceMinutes"
          type="number"
          min={0}
          defaultValue={15}
          placeholder={t("forms.tasks.graceMinutesPlaceholder")}
        />
      </div>
      {state.error ? <p className="text-sm text-destructive sm:col-span-2">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-muted-foreground sm:col-span-2">{state.success}</p> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.tasks.submitCreateTemplate")}
      </Button>
    </form>
  );
}
