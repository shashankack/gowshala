"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/locale-provider";

function redirectForRoles(roles: string[]) {
  if (roles.includes("ADMIN")) {
    window.location.assign("/admin");
    return;
  }
  if (roles.includes("SUPERVISOR")) {
    window.location.assign("/supervisor");
    return;
  }
  window.location.assign("/employee/today");
}

export function AdminLoginForm() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = event.currentTarget;
    const body = {
      mode: "admin" as const,
      email: String(new FormData(form).get("email") ?? ""),
      password: String(new FormData(form).get("password") ?? ""),
    };

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        roles?: string[];
        redirectTo?: string;
      };
      if (!res.ok) {
        setError(data.error || t("errors.auth.loginFailed"));
        return;
      }
      if (data.redirectTo) {
        window.location.assign(data.redirectTo);
        return;
      }
      redirectForRoles(data.roles ?? []);
    } catch {
      setError(t("errors.auth.loginFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.signingIn") : t("login.submitAdmin")}
      </Button>
    </form>
  );
}

export function EmployeeLoginForm() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const formData = new FormData(event.currentTarget);
    const body = {
      mode: "employee" as const,
      identifier: String(formData.get("identifier") ?? ""),
      pin: String(formData.get("pin") ?? ""),
    };

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        roles?: string[];
        redirectTo?: string;
      };
      if (!res.ok) {
        setError(data.error || t("errors.auth.loginFailed"));
        return;
      }
      if (data.redirectTo) {
        window.location.assign(data.redirectTo);
        return;
      }
      redirectForRoles(data.roles ?? []);
    } catch {
      setError(t("errors.auth.loginFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("common.signingIn") : t("login.submitEmployee")}
      </Button>
    </form>
  );
}
