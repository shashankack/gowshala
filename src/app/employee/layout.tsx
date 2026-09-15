import type { ReactNode } from "react";
import { headers } from "next/headers";

import { DesktopBlockedMessage, MobileOnlyGate } from "@/components/layout/mobile-only-gate";
import { isEmployeeUiDevBypass } from "@/lib/env/runtime";
import { isMobileUserAgent } from "@/lib/utils/mobile";

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const bypass = isEmployeeUiDevBypass();

  if (!bypass) {
    const headerList = await headers();
    const ua = headerList.get("user-agent");
    if (!isMobileUserAgent(ua)) {
      return (
        <DesktopBlockedMessage reason="The employee app only works on a real mobile phone. Open this link on your phone." />
      );
    }
  }

  return <MobileOnlyGate devBypass={bypass}>{children}</MobileOnlyGate>;
}
