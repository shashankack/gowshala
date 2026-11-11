"use client";

import { useEffect, useState } from "react";

import { StatusAlert } from "@/components/ui/status-alert";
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
    return <p className="text-sm text-muted-foreground">{t("common.checkingDevice")}</p>;
  }

  if (!allowed) {
    return (
      <div className="space-y-2">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          {t("login.sectionEmployeeEyebrow")}
        </p>
        <h2 className="font-display text-xl font-semibold">
          {t("login.sectionEmployeeTitlePhoneRequired")}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("login.sectionEmployeeBlockedBody")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {devBypass ? (
        <StatusAlert tone="info" className="border-accent/40 bg-accent/15 text-xs font-semibold text-foreground">
          {t("login.devBypassBanner")}
        </StatusAlert>
      ) : null}
      <div className="space-y-1">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          {t("login.sectionEmployeeEyebrow")}
        </p>
        <h2 className="font-display text-xl font-semibold">{t("login.sectionEmployeeTitlePin")}</h2>
      </div>
      <EmployeeLoginForm />
    </div>
  );
}
