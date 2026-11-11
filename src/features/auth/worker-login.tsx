"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { GowshalaMark } from "@/components/worker/mark";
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
    <div className="worker-app min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
        <div className="relative h-56 overflow-hidden sm:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/login-hero.jpg"
            alt=""
            className="h-full w-full object-cover object-[50%_40%]"
          />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#f6f0e4]" />
        </div>

        <div className="flex flex-1 flex-col gap-5 px-5 pb-8 pt-3">
          <div className="flex items-center gap-2">
            <GowshalaMark className="size-9" />
            <span className="font-display text-xl font-semibold text-[#214b3a]">{t("common.brand")}</span>
          </div>

          <div>
            <h1 className="font-display text-[1.75rem] font-semibold leading-tight text-[#214b3a]">
              {t("worker.login.title")}
            </h1>
            <p className="mt-1.5 text-[#5c675c]">{t("worker.login.sub")}</p>
          </div>

          {showEmployee ? (
            <form onSubmit={submitEmployee} className="space-y-3">
              <label className="sr-only" htmlFor="worker-id">
                {t("worker.login.mobile")}
              </label>
              <div className="flex overflow-hidden rounded-2xl bg-[#fffdf7] ring-1 ring-[#214b3a]/10">
                <span className="grid place-items-center border-r border-[#214b3a]/10 px-3 text-sm text-[#5c675c]">
                  +91
                </span>
                <input
                  id="worker-id"
                  autoComplete="username"
                  inputMode="tel"
                  placeholder={t("login.identifierPlaceholder")}
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  className="h-12 w-full bg-transparent px-3 outline-none"
                />
              </div>
              <label className="sr-only" htmlFor="worker-pin">
                {t("worker.login.pin")}
              </label>
              <input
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
                className="h-12 w-full rounded-2xl bg-[#fffdf7] px-3 tracking-[0.2em] outline-none ring-1 ring-[#214b3a]/10"
              />
              <button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]"
              >
                {pending ? t("common.signingIn") : t("worker.login.submit")}
              </button>
            </form>
          ) : (
            <p className="text-sm text-[#5c675c]">{t("login.sectionEmployeeBlockedBody")}</p>
          )}

          {error ? <p className="text-sm text-[#a33b24]">{error}</p> : null}

          <div className="mt-auto space-y-3 pt-6">
            <button
              type="button"
              onClick={() => setAdminOpen((open) => !open)}
              className="mx-auto block text-sm text-[#78796a] underline-offset-4 hover:underline"
            >
              {t("worker.login.management")}
            </button>
            {adminOpen ? (
              <form onSubmit={submitAdmin} className="space-y-2 rounded-2xl bg-[#fffdf7] p-4 ring-1 ring-[#214b3a]/10">
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(event) => setAdminEmail(event.target.value)}
                  placeholder={t("login.emailLabel")}
                  className="h-11 w-full rounded-xl border border-[#214b3a]/10 bg-white px-3"
                />
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(event) => setAdminPassword(event.target.value)}
                  placeholder={t("login.passwordLabel")}
                  className="h-11 w-full rounded-xl border border-[#214b3a]/10 bg-white px-3"
                />
                <button
                  type="submit"
                  disabled={pending}
                  className="h-11 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]"
                >
                  {pending ? t("common.signingIn") : t("login.submitAdmin")}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
