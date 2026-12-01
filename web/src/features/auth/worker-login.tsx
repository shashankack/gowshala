"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { GowshalaMark } from "@/components/worker/mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { useT } from "@/i18n/locale-provider";
import type { EmployeeCard } from "@/lib/auth/employee-login";
import { cn } from "@/lib/utils";

function redirectForRoles(roles: string[]) {
  if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) {
    window.location.assign("/admin");
    return;
  }
  window.location.assign("/employee/today");
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? "").concat(parts[1]?.[0] ?? "").toUpperCase();
}

export function WorkerLogin({
  showEmployee,
  employeeLoginRequired = true,
  cards = [],
}: {
  showEmployee: boolean;
  employeeLoginRequired?: boolean;
  cards?: EmployeeCard[];
}) {
  const t = useT();
  const [tab, setTab] = useState<"employee" | "admin">(
    showEmployee ? "employee" : "admin",
  );
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  function resolvedIdentifier() {
    const trimmed = identifier.trim();
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
    return trimmed;
  }

  function switchTab(next: string) {
    setTab(next === "admin" ? "admin" : "employee");
    setError(null);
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
        body: JSON.stringify({ mode: "employee", identifier: id, pin }),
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

  async function openCard(userId: string) {
    setPending(true);
    setOpeningId(userId);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "employee-card", userId }),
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
      setOpeningId(null);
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
        body: JSON.stringify({
          mode: "admin",
          email: adminEmail,
          password: adminPassword,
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
      redirectForRoles(data.roles ?? ["ADMIN"]);
    } catch {
      setError(t("errors.auth.loginFailed"));
    } finally {
      setPending(false);
    }
  }

  const showDialCode = /^\d/.test(identifier.trim());
  const heading =
    tab === "admin"
      ? t("login.sectionAdminTitle")
      : employeeLoginRequired
        ? t("login.sectionEmployeeTitlePin")
        : t("login.sectionEmployeeTitleCards");
  const hint =
    tab === "admin"
      ? t("login.sectionAdminHint")
      : employeeLoginRequired
        ? t("worker.login.sub")
        : t("login.cardHint");

  return (
    <div className="relative flex min-h-dvh bg-background">
      <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 md:top-8 md:right-8">
        <LocaleSwitcher size="sm" />
      </div>

      <section className="hidden w-[min(26rem,38vw)] shrink-0 flex-col justify-center bg-[#214b3a] px-12 text-[#f7f2e8] md:flex lg:w-[30rem] lg:px-16">
        <div className="w-fit rounded-full bg-[hsl(40_38%_93%)] p-2">
          <GowshalaMark className="size-14 ring-1 ring-white/20" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">
          {t("common.brand")}
        </h1>
        <p className="mt-3 max-w-[16rem] text-lg leading-snug text-[#f7f2e8]/88">
          {t("common.tagline")}
        </p>
        <p className="mt-6 max-w-[16rem] text-sm leading-relaxed text-[#f7f2e8]/60">
          {t("login.intro")}
        </p>
      </section>

      <main className="flex flex-1 items-start justify-center px-6 pt-24 pb-12 md:items-center md:py-16">
        <div className={cn("w-full", employeeLoginRequired ? "max-w-[22.5rem]" : "max-w-[26rem]")}>
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <GowshalaMark className="size-11" />
            <div>
              <p className="font-display text-xl font-semibold leading-none">
                {t("common.brand")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("common.tagline")}
              </p>
            </div>
          </div>

          <h2 className="font-display text-[1.75rem] font-semibold tracking-tight text-foreground">
            {heading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {hint}
          </p>

          <div className="mt-7 grid h-11 grid-cols-2 rounded-xl bg-foreground/[0.06] p-1">
            <button
              type="button"
              disabled={!showEmployee}
              aria-pressed={tab === "employee"}
              onClick={() => switchTab("employee")}
              className={cn(
                "rounded-lg text-sm font-semibold transition disabled:opacity-40",
                tab === "employee"
                  ? "bg-[#214b3a] text-[#f7f2e8]"
                  : "text-foreground/60 hover:text-foreground",
              )}
            >
              {t("login.tabWorker")}
            </button>
            <button
              type="button"
              aria-pressed={tab === "admin"}
              onClick={() => switchTab("admin")}
              className={cn(
                "rounded-lg text-sm font-semibold transition",
                tab === "admin"
                  ? "bg-[#214b3a] text-[#f7f2e8]"
                  : "text-foreground/60 hover:text-foreground",
              )}
            >
              {t("login.tabAdmin")}
            </button>
          </div>

          {error ? (
            <div className="mt-5">
              <StatusAlert tone="error">{error}</StatusAlert>
            </div>
          ) : null}

          <div className="mt-5">
            {tab === "employee" ? (
              showEmployee && !employeeLoginRequired ? (
                cards.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("login.cardEmpty")}</p>
                ) : (
                  <ul className="space-y-2">
                    {cards.map((card) => {
                      const opening = openingId === card.userId;
                      return (
                        <li key={card.userId}>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => openCard(card.userId)}
                            className="flex w-full items-center gap-3 rounded-2xl border border-border/70 bg-card px-3.5 py-3 text-left transition hover:border-primary/40 disabled:opacity-60"
                          >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#214b3a] text-sm font-semibold text-[#f7f2e8]">
                              {opening ? (
                                <Loader2 className="size-4 animate-spin" aria-hidden />
                              ) : (
                                initials(card.displayName) || "•"
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-display text-lg font-semibold leading-tight">
                                {card.displayName}
                              </span>
                              <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                                {[card.employeeCode, card.team].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : showEmployee ? (
                <form onSubmit={submitEmployee} className="space-y-4">
                  <Field id="worker-id" label={t("worker.login.mobile")}>
                    <div className="flex h-12 items-center rounded-xl border border-input bg-card px-3 transition focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
                      {showDialCode ? (
                        <span className="mr-2 shrink-0 text-sm text-muted-foreground">
                          +91
                        </span>
                      ) : null}
                      <input
                        id="worker-id"
                        autoComplete="username"
                        inputMode="tel"
                        placeholder={t("login.identifierPlaceholder")}
                        value={identifier}
                        onChange={(event) => setIdentifier(event.target.value)}
                        className="h-full w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
                      />
                    </div>
                  </Field>
                  <Field id="worker-pin" label={t("worker.login.pin")}>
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
                      onChange={(event) =>
                        setPin(
                          event.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      className="tracking-[0.22em]"
                    />
                  </Field>
                  <Button
                    type="submit"
                    disabled={pending}
                    aria-busy={pending}
                    className="h-11 w-full"
                  >
                    {pending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    {pending
                      ? t("common.signingIn")
                      : t("login.submitEmployee")}
                  </Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("login.sectionEmployeeBlockedBody")}
                </p>
              )
            ) : (
              <form onSubmit={submitAdmin} className="space-y-4">
                <Field id="admin-email" label={t("login.emailLabel")}>
                  <Input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={adminEmail}
                    onChange={(event) => setAdminEmail(event.target.value)}
                    placeholder={t("login.emailPlaceholder")}
                  />
                </Field>
                <Field id="admin-password" label={t("login.passwordLabel")}>
                  <Input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    minLength={8}
                    value={adminPassword}
                    onChange={(event) => setAdminPassword(event.target.value)}
                    placeholder={t("login.passwordPlaceholder")}
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={pending}
                  aria-busy={pending}
                  className="h-11 w-full"
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : null}
                  {pending ? t("common.signingIn") : t("login.submitAdmin")}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
