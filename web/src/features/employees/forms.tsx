"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import { createEmployeeAction, type FormState } from "@/features/employees/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CreateEmployeeForm() {
  const t = useT();
  const [state, action, pending] = useActionState(createEmployeeAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="employeeCode">{t("forms.employee.staffCodeLabel")}</Label>
        <Input
          id="employeeCode"
          name="employeeCode"
          required
          placeholder={t("forms.employee.staffCodePlaceholder")}
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="displayName">{t("forms.employee.fullNameLabel")}</Label>
        <Input
          id="displayName"
          name="displayName"
          required
          placeholder={t("forms.employee.fullNamePlaceholder")}
          autoComplete="name"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">{t("forms.employee.phoneOptionalLabel")}</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="numeric"
          required
          pattern="[6-9]\d{9}"
          minLength={10}
          maxLength={10}
          placeholder={t("forms.employee.phonePlaceholder")}
          autoComplete="tel"
        />
        <p className="text-xs text-muted-foreground">{t("forms.employee.phoneHint")}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="team">{t("forms.employee.teamOptionalLabel")}</Label>
        <Input id="team" name="team" placeholder={t("forms.employee.teamPlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pin">{t("forms.employee.pinLabel")}</Label>
        <Input
          id="pin"
          name="pin"
          pattern="\d{4,6}"
          minLength={4}
          maxLength={6}
          inputMode="numeric"
          placeholder={t("forms.employee.pinPlaceholder")}
          autoComplete="new-password"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="role">{t("forms.employee.roleLabel")}</Label>
        <Select id="role" name="role" defaultValue="EMPLOYEE">
          <option value="EMPLOYEE">{t("forms.employee.roleEmployee")}</option>
          <option value="SUPERVISOR">{t("forms.employee.roleSupervisor")}</option>
        </Select>
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.employee.submitAddEmployee")}
      </Button>
    </form>
  );
}
