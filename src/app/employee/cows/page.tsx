import { redirect } from "next/navigation";

import { WorkerMain } from "@/components/worker/shell";
import { HerdGrid } from "@/features/worker/herd";
import { requirePermission } from "@/server/permissions/check";
import { listHerd } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeCowsPage() {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  let cows: Awaited<ReturnType<typeof listHerd>> = [];
  try {
    cows = await listHerd();
  } catch {
    cows = [];
  }

  return (
    <WorkerMain>
      <HerdGrid cows={cows} />
    </WorkerMain>
  );
}
