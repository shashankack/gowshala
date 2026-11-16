import type { Metadata } from "next";
import type { ReactNode } from "react";

import { OwnerChrome } from "@/components/owner/shell";
import { apiGet } from "@/lib/api/client";
import { requireOwnerMe } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const FARM_TTL_MS = 5 * 60_000;
let farmCache: { at: number; name: string } | null = null;

async function loadFarmName() {
  if (farmCache && Date.now() - farmCache.at < FARM_TTL_MS) return farmCache.name;
  try {
    const res = await apiGet<{ data: { name: string } }>("/api/v1/owner", { view: "settings" });
    const name = res.data.name || "Gowshala";
    farmCache = { at: Date.now(), name };
    return name;
  } catch {
    return farmCache?.name ?? "Gowshala";
  }
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [, farmName] = await Promise.all([requireOwnerMe(), loadFarmName()]);
  return <OwnerChrome farmName={farmName}>{children}</OwnerChrome>;
}
