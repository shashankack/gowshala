"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  adminLoginAction,
  employeeLoginAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { useT } from "@/i18n/locale-provider";

const initialState: AuthActionState = {};

export function AdminLoginForm() {
  const t = useT();
  const [state, action, pending] = useActionState(adminLoginAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="admin-email">{t("login.emailLabel")}</Label>
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder={t("login.emailPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="admin-password">{t("login.passwordLabel")}</Label>
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          placeholder={t("login.passwordPlaceholder")}
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.signingIn") : t("login.submitAdmin")}
      </Button>
    </form>
  );
}

export function EmployeeLoginForm() {
  const t = useT();
  const [state, action, pending] = useActionState(employeeLoginAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label htmlFor="employee-id">{t("login.identifierLabel")}</Label>
        <Input
          id="employee-id"
          name="identifier"
          autoComplete="username"
          required
          placeholder={t("login.identifierPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="employee-pin">{t("login.pinLabel")}</Label>
        <Input
          id="employee-pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          pattern="\d{4,6}"
          minLength={4}
          maxLength={6}
          placeholder={t("login.pinPlaceholder")}
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.signingIn") : t("login.submitEmployee")}
      </Button>
    </form>
  );
}
