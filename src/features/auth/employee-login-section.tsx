"use client";

import { useEffect, useState } from "react";

import { EmployeeLoginForm } from "@/features/auth/login-forms";
import { useT } from "@/i18n/locale-provider";
import { isRealMobileClient } from "@/lib/utils/mobile";

export function EmployeeLoginSection({ devBypass = false }: { devBypass?: boolean }) {
  const t = useT();
  const [allowed, setAllowed] = useState<boolean | null>(devBypass ? true : null);

  useEffect(() => {
    if (devBypass) {
      setAllowed(true);
      return;
    }
    setAllowed(isRealMobileClient());
  }, [devBypass]);

  if (allowed === null) {
    return (
      <div className="border-t border-border/70 pt-8">
        <p className="text-sm text-muted-foreground">{t("common.checkingDevice")}</p>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="border-t border-border/70 pt-8 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
          {t("login.sectionEmployeeEyebrow")}
        </p>
        <h2 className="font-display text-xl font-semibold">{t("login.sectionEmployeeTitlePhoneRequired")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("login.sectionEmployeeBlockedBody")}
        </p>
      </div>
    );
  }

  return (
    <div className="border-t border-border/70 pt-8 space-y-4">
      {devBypass ? (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
          {t("login.devBypassBanner")}
        </p>
      ) : null}
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
          {t("login.sectionEmployeeEyebrow")}
        </p>
        <h2 className="font-display text-xl font-semibold">{t("login.sectionEmployeeTitlePin")}</h2>
      </div>
      <EmployeeLoginForm />
    </div>
  );
}
