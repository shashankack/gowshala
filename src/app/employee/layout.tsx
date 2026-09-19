import type { ReactNode } from "react";
import { headers } from "next/headers";

import { EmployeeNav } from "@/components/layout/employee-nav";
import { DesktopBlockedMessage, MobileOnlyGate } from "@/components/layout/mobile-only-gate";
import { getTranslator } from "@/i18n/server";
import { isEmployeeUiDevBypass } from "@/lib/env/runtime";
import { isMobileUserAgent } from "@/lib/utils/mobile";

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const bypass = isEmployeeUiDevBypass();

  if (!bypass) {
    const headerList = await headers();
    const ua = headerList.get("user-agent");
    if (!isMobileUserAgent(ua)) {
      const t = await getTranslator();
      return <DesktopBlockedMessage reason={t("employee.desktopBlockedReason")} />;
    }
  }

  return (
    <MobileOnlyGate devBypass={bypass}>
      <div className="employee-shell [&_main.app-scene]:pb-28">
        <EmployeeNav />
        {children}
      </div>
    </MobileOnlyGate>
  );
}
