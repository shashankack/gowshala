import type { ReactNode } from "react";

import { OwnerChrome } from "@/components/owner/shell";
import { apiGet } from "@/lib/api/client";
import { requireOwnerMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireOwnerMe();

  let farmName = "Gowshala";
  try {
    const res = await apiGet<{ data: { name: string } }>("/api/v1/owner", { view: "settings" });
    farmName = res.data.name || farmName;
  } catch {
    /* chrome still renders if the API is briefly unavailable */
  }
  return <OwnerChrome farmName={farmName}>{children}</OwnerChrome>;
}
