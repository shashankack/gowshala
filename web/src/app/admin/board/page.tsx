import { OwnerMain } from "@/components/owner/shell";
import { OwnerBoard } from "@/features/owner/board";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import { farmDateKey } from "@/lib/formatting/farm-time";
import type { FarmOpsTask } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerBoardPage() {
  await requireOwnerMe();
  const tasks = await apiData<FarmOpsTask[]>("/api/v1/tasks", { view: "board", date: farmDateKey() });
  return (
    <OwnerMain>
      <OwnerBoard tasks={tasks} />
    </OwnerMain>
  );
}
