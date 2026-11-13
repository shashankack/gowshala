"use client";

import { useActionState, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import {
  createEmployeeAction,
  updateEmployeeAction,
  type FormState,
} from "@/features/employees/actions";
import type { Person } from "@/features/employees/types";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

const initial: FormState = {};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Choice({
  name,
  value,
  defaultChecked,
  title,
  hint,
}: {
  name: string;
  value: string;
  defaultChecked?: boolean;
  title: string;
  hint: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col gap-1 rounded-2xl border border-border bg-card px-3.5 py-3 transition",
        "has-[:checked]:border-primary has-[:checked]:bg-primary/8",
      )}
    >
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="sr-only" />
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>
    </label>
  );
}

export function PersonForm({
  person,
  onDone,
}: {
  person?: Person;
  onDone: (message: string) => void;
}) {
  const t = useT();
  const editing = Boolean(person);
  const [state, action, pending] = useActionState(
    editing ? updateEmployeeAction : createEmployeeAction,
    initial,
  );

  useEffect(() => {
    if (state.success) onDone(state.success);
  }, [state.success, onDone]);

  const phone = (person?.phone ?? "").replace(/\D/g, "").slice(-10);
  const role = person?.role === "SUPERVISOR" ? "SUPERVISOR" : "EMPLOYEE";
  const active = person?.employmentStatus !== "INACTIVE";
  const lockedRole = person?.role === "ADMIN";

  return (
    <form action={action} className="flex min-h-0 flex-1 flex-col">
      {person ? <input type="hidden" name="profileId" value={person.profileId} /> : null}
      {lockedRole ? <input type="hidden" name="role" value="EMPLOYEE" /> : null}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">

      <Section title={t("forms.employee.sectionWho")}>
        <Field label={t("forms.employee.fullNameLabel")}>
          <Input
            name="displayName"
            required
            defaultValue={person?.displayName}
            placeholder={t("forms.employee.fullNamePlaceholder")}
            autoComplete="name"
          />
        </Field>
        <Field label={t("forms.employee.staffCodeLabel")} hint={t("forms.employee.codeHint")}>
          <Input
            name="employeeCode"
            required
            defaultValue={person?.employeeCode}
            placeholder={t("forms.employee.staffCodePlaceholder")}
            autoComplete="off"
            autoCapitalize="characters"
          />
        </Field>
      </Section>

      <Section title={t("forms.employee.sectionSignIn")}>
        <Field label={t("forms.employee.phoneOptionalLabel")} hint={t("forms.employee.phoneHint")}>
          <div className="flex">
            <span className="flex h-11 items-center rounded-l-xl border border-r-0 border-input bg-secondary px-3 text-sm font-medium text-muted-foreground md:h-12">
              +91
            </span>
            <Input
              name="phone"
              type="tel"
              inputMode="numeric"
              required
              pattern="[6-9][0-9]{9}"
              minLength={10}
              maxLength={10}
              defaultValue={phone}
              placeholder={t("forms.employee.phonePlaceholder")}
              autoComplete="tel"
              className="rounded-l-none"
            />
          </div>
        </Field>
        <Field
          label={editing ? t("forms.employee.pinEditLabel") : t("forms.employee.pinLabel")}
          hint={editing ? t("forms.employee.pinEditHint") : t("forms.employee.pinHint")}
        >
          <Input
            name="pin"
            inputMode="numeric"
            pattern="\d{4,6}"
            minLength={4}
            maxLength={6}
            required={!editing}
            placeholder={t("forms.employee.pinPlaceholder")}
            autoComplete="new-password"
          />
        </Field>
      </Section>

      <Section title={t("forms.employee.sectionFarm")}>
        <Field label={t("forms.employee.teamOptionalLabel")}>
          <Input
            name="team"
            defaultValue={person?.team ?? ""}
            placeholder={t("forms.employee.teamPlaceholder")}
          />
        </Field>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-sm font-medium">{t("forms.employee.roleLabel")}</p>
          {lockedRole ? (
            <p className="text-sm text-muted-foreground">{t("forms.employee.roleAdminLocked")}</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice
                name="role"
                value="EMPLOYEE"
                defaultChecked={role === "EMPLOYEE"}
                title={t("forms.employee.roleEmployee")}
                hint={t("forms.employee.roleEmployeeHint")}
              />
              <Choice
                name="role"
                value="SUPERVISOR"
                defaultChecked={role === "SUPERVISOR"}
                title={t("forms.employee.roleSupervisor")}
                hint={t("forms.employee.roleSupervisorHint")}
              />
            </div>
          )}
        </div>
        {editing ? (
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-medium">{t("forms.employee.statusLabel")}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice
                name="employmentStatus"
                value="ACTIVE"
                defaultChecked={active}
                title={t("common.active")}
                hint={t("forms.employee.statusActiveHint")}
              />
              <Choice
                name="employmentStatus"
                value="INACTIVE"
                defaultChecked={!active}
                title={t("common.inactive")}
                hint={t("forms.employee.statusInactiveHint")}
              />
            </div>
          </div>
        ) : null}
      </Section>

      </div>
      {state.error ? <StatusAlert tone="error" className="mt-4">{state.error}</StatusAlert> : null}
      <div className="mt-4 flex shrink-0 flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => onDone("")} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending
            ? t("common.saving")
            : editing
              ? t("forms.employee.submitSave")
              : t("forms.employee.submitAddEmployee")}
        </Button>
      </div>
    </form>
  );
}
