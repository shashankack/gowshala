import { OwnerMain } from "@/components/owner/shell";
import { OwnerBoard } from "@/features/owner/board";
import { farmDateKey } from "@/lib/formatting/farm-time";
import { requireOwnerPage } from "@/server/owner/guard";
import { listFarmOpsBoard } from "@/server/tasks/service";

export const revalidate = 0;

export default async function OwnerBoardPage() {
  await requireOwnerPage();
  const tasks = await listFarmOpsBoard(farmDateKey());
  return (
    <OwnerMain>
      <OwnerBoard tasks={tasks} />
    </OwnerMain>
  );
}
