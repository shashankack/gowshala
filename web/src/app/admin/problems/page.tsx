import { OwnerMain } from "@/components/owner/shell";
import { OwnerProblems } from "@/features/owner/problems";
import { afterGate, requireOwnerMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { ProblemRow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminProblemsPage() {
  const problems = await afterGate(
    requireOwnerMe(),
    apiDataOr<ProblemRow[]>("/api/v1/worker", { view: "problems" }, []),
  );
  return (
    <OwnerMain>
      <OwnerProblems problems={problems} />
    </OwnerMain>
  );
}
