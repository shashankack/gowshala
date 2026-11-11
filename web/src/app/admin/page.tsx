import { OwnerMain } from "@/components/owner/shell";
import { OwnerHome } from "@/features/owner/home";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { OwnerDashboard } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireOwnerMe();
  const data = await apiData<OwnerDashboard>("/api/v1/owner", { view: "dashboard" });

  return (
    <OwnerMain>
      <OwnerHome data={data} />
    </OwnerMain>
  );
}
