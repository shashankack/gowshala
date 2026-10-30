import type { ReactNode } from "react";

import { OwnerChrome } from "@/components/owner/shell";
import { getFarmSettings } from "@/server/owner/service";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  let farmName = "Gowshala";
  try {
    const farm = await getFarmSettings();
    farmName = farm.name;
  } catch {
    /* chrome still renders if D1 is briefly unavailable */
  }
  return <OwnerChrome farmName={farmName}>{children}</OwnerChrome>;
}
