import { OwnerMain } from "@/components/owner/shell";
import { OwnerHome } from "@/features/owner/home";
import { requireOwnerPage } from "@/server/owner/guard";
import { getOwnerDashboard } from "@/server/owner/service";

export const revalidate = 0;

export default async function AdminPage() {
  const user = await requireOwnerPage();
  const data = await getOwnerDashboard(user.displayName);

  return (
    <OwnerMain>
      <OwnerHome data={data} />
    </OwnerMain>
  );
}
