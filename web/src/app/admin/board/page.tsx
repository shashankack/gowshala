import { DayCalendar } from "@/components/admin/day-calendar";
import { OwnerMain } from "@/components/owner/shell";
import { OwnerBoard } from "@/features/owner/board";
import { afterGate, requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import { readFarmDate } from "@/lib/formatting/farm-time";
import type { FarmOpsTask } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerBoardPage({
  searchParams,
}: {
  searchParams?: Promise<{ date?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const date = readFarmDate(params.date);
  const tasks = await afterGate(
    requireOwnerMe(),
    apiData<FarmOpsTask[]>("/api/v1/tasks", { view: "board", date }),
  );
  return (
    <OwnerMain>
      <DayCalendar date={date} />
      <OwnerBoard tasks={tasks} />
    </OwnerMain>
  );
}
