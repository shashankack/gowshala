import { WorkerMain } from "@/components/worker/shell";
import { HerdGrid } from "@/features/worker/herd";
import { requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { HerdCow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function EmployeeCowsPage() {
  await requirePermissionMe("cow.read");

  const cows = await apiDataOr<HerdCow[]>("/api/v1/worker", { view: "herd" }, []);

  return (
    <WorkerMain>
      <HerdGrid cows={cows} />
    </WorkerMain>
  );
}
