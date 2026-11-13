import { OwnerMain } from "@/components/owner/shell";
import { OwnerHome } from "@/features/owner/home";
import { afterGate, requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { OwnerDashboard } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const data = await afterGate(
    requireOwnerMe(),
    apiData<OwnerDashboard>("/api/v1/owner", { view: "dashboard" }),
  );

  return (
    <OwnerMain>
      <OwnerHome data={data} />
    </OwnerMain>
  );
}
