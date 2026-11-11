"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { GowshalaMark } from "@/components/worker/mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { StatusAlert } from "@/components/ui/status-alert";
import { useT } from "@/i18n/locale-provider";

function redirectForRoles(roles: string[]) {
  if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) {
    window.location.assign("/admin");
    return;
  }
  window.location.assign("/employee/today");
}

export function WorkerLogin({ showEmployee }: { showEmployee: boolean }) {
  const t = useT();
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  function resolvedIdentifier() {
    const trimmed = identifier.trim();
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    return trimmed;
  }

  async function submitEmployee(event: FormEvent) {
    event.preventDefault();
    const id = resolvedIdentifier();
    if (id.length < 3) {
      setError(t("worker.login.wrongPhone"));
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError(t("errors.auth.invalidEmployeePinInput"));
      return;
    }

    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "employee",
          identifier: id,
          pin,
        }),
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

  async function submitAdmin(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "admin", email: adminEmail, password: adminPassword }),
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
      redirectForRoles(data.roles ?? ["ADMIN"]);
    } catch {
      setError(t("errors.auth.loginFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground md:grid md:grid-cols-2">
      <div className="relative h-[42vw] min-h-48 max-h-72 overflow-hidden md:h-auto md:min-h-dvh md:max-h-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/login-hero.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-background/40" />
        <div className="absolute bottom-4 left-5 right-5 hidden md:bottom-10 md:left-10 md:right-10 md:block">
          <p className="font-display text-4xl font-semibold leading-tight tracking-tight text-primary-foreground drop-shadow-sm lg:text-5xl">
            {t("home.heroLine1")}
            <br />
            {t("home.heroLine2")}
          </p>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center px-5 pb-10 pt-4 sm:px-8 md:px-12 lg:px-16 xl:px-20">
        <div className="mx-auto w-full max-w-md md:mx-0 md:max-w-lg">
          <div className="flex items-center gap-3">
            <GowshalaMark className="size-10 md:size-12" />
            <span className="font-display text-2xl font-semibold tracking-tight text-primary md:text-3xl">
              {t("common.brand")}
            </span>
          </div>

          <div className="mt-6 md:mt-8">
            <h1 className="font-display text-3xl font-semibold leading-tight text-primary md:text-4xl">
              {t("worker.login.title")}
            </h1>
            <p className="mt-2 text-base text-muted-foreground md:text-lg">{t("worker.login.sub")}</p>
          </div>

          {showEmployee ? (
            <form onSubmit={submitEmployee} className="mt-6 space-y-4 md:mt-8">
              <div className="space-y-2">
                <Label htmlFor="worker-id">{t("worker.login.mobile")}</Label>
                <div className="flex overflow-hidden rounded-xl bg-card ring-1 ring-border">
                  <span className="grid place-items-center border-r border-border px-3 text-sm text-muted-foreground sm:px-4">
                    +91
                  </span>
                  <Input
                    id="worker-id"
                    autoComplete="username"
                    inputMode="tel"
                    placeholder={t("login.identifierPlaceholder")}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    className="h-12 border-0 bg-transparent shadow-none focus-visible:ring-0 md:h-14"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="worker-pin">{t("worker.login.pin")}</Label>
                <Input
                  id="worker-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  pattern="\d{4,6}"
                  minLength={4}
                  maxLength={6}
                  required
                  placeholder={t("worker.login.pinPlaceholder")}
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="h-12 tracking-[0.2em] md:h-14"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={pending}>
                {pending ? t("common.signingIn") : t("worker.login.submit")}
              </Button>
            </form>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">{t("login.sectionEmployeeBlockedBody")}</p>
          )}

          {error ? <StatusAlert tone="error" className="mt-3">{error}</StatusAlert> : null}

          <div className="mt-8 space-y-4 md:mt-10">
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
                {t("worker.login.management")}
              </span>
              <Separator className="flex-1" />
            </div>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => setAdminOpen((open) => !open)}
            >
              {adminOpen ? t("common.cancel") : t("login.sectionAdminTitle")}
            </Button>
            {adminOpen ? (
              <form onSubmit={submitAdmin} className="space-y-3 rounded-2xl border border-border bg-card p-4 md:p-5">
                <div className="space-y-2">
                  <Label htmlFor="admin-email">{t("login.emailLabel")}</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(event) => setAdminEmail(event.target.value)}
                    placeholder={t("login.emailLabel")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admin-password">{t("login.passwordLabel")}</Label>
                  <Input
                    id="admin-password"
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(event) => setAdminPassword(event.target.value)}
                    placeholder={t("login.passwordLabel")}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={pending}>
                  {pending ? t("common.signingIn") : t("login.submitAdmin")}
                </Button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
