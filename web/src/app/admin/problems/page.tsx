import { OwnerMain } from "@/components/owner/shell";
import { OwnerProblems } from "@/features/owner/problems";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { ProblemRow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminProblemsPage() {
  await requireOwnerMe();
  const problems = await apiDataOr<ProblemRow[]>("/api/v1/worker", { view: "problems" }, []);
  return (
    <OwnerMain>
      <OwnerProblems problems={problems} />
    </OwnerMain>
  );
}
