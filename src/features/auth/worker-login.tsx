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
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [phoneMasked, setPhoneMasked] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  function identifier() {
    const digits = phone.replace(/\D/g, "");
    return digits.length === 10 ? digits : phone.trim();
  }

  async function sendOtp() {
    const id = identifier();
    if (id.replace(/\D/g, "").length < 3) {
      setError(t("worker.login.wrongPhone"));
      return false;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: id }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; phoneMasked?: string };
      if (!res.ok) {
        setError(data.error || t("errors.auth.smsFailed"));
        return false;
      }
      setPhoneMasked(data.phoneMasked || id);
      setStep("otp");
      setOtp("");
      return true;
    } catch {
      setError(t("errors.auth.smsFailed"));
      return false;
    } finally {
      setPending(false);
    }
  }

  async function submitEmployee(event: FormEvent) {
    event.preventDefault();
    if (step === "phone") {
      await sendOtp();
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "otp",
          identifier: identifier(),
          otp,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; roles?: string[]; redirectTo?: string };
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
      const data = (await res.json().catch(() => ({}))) as { error?: string; roles?: string[]; redirectTo?: string };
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
              {step === "otp" ? t("worker.login.otpTitle") : t("worker.login.title")}
            </h1>
            <p className="mt-1.5 text-[#5c675c]">
              {step === "otp" ? t("worker.login.otpSub", { phone: phoneMasked }) : t("worker.login.sub")}
            </p>
          </div>

          {showEmployee ? (
            <form onSubmit={submitEmployee} className="space-y-3">
              {step === "phone" ? (
                <>
                  <label className="sr-only" htmlFor="mobile">
                    {t("worker.login.mobile")}
                  </label>
                  <div className="flex overflow-hidden rounded-2xl bg-[#fffdf7] ring-1 ring-[#214b3a]/10">
                    <span className="grid place-items-center border-r border-[#214b3a]/10 px-3 text-sm text-[#5c675c]">
                      +91
                    </span>
                    <input
                      id="mobile"
                      inputMode="numeric"
                      autoComplete="username"
                      placeholder="98765 43210"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="h-12 w-full bg-transparent px-3 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pending}
                    className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]"
                  >
                    {pending ? t("worker.login.sending") : t("worker.login.sendOtp")}
                  </button>
                </>
              ) : (
                <>
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    minLength={6}
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="h-12 w-full rounded-2xl bg-[#fffdf7] px-3 tracking-[0.3em] outline-none ring-1 ring-[#214b3a]/10"
                  />
                  <button
                    type="submit"
                    disabled={pending}
                    className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]"
                  >
                    {pending ? t("common.signingIn") : t("worker.login.verify")}
                  </button>
                  <div className="flex justify-between gap-3 text-sm">
                    <button
                      type="button"
                      disabled={pending}
                      className="font-semibold text-[#214b3a]"
                      onClick={() => void sendOtp()}
                    >
                      {t("worker.login.resend")}
                    </button>
                    <button
                      type="button"
                      className="text-[#5c675c]"
                      onClick={() => {
                        setStep("phone");
                        setOtp("");
                        setError(null);
                      }}
                    >
                      {t("worker.login.changeNumber")}
                    </button>
                  </div>
                </>
              )}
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
