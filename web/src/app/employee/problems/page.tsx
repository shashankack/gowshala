import { WorkerMain } from "@/components/worker/shell";
import { ProblemsBoard } from "@/features/worker/problems-board";
import { hasPermission, requirePermissionMe } from "@/lib/api/auth";
import { apiDataOr } from "@/lib/api/data";
import type { HerdCow, ProblemRow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function EmployeeProblemsPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  const me = await requirePermissionMe("task_instance.read");

  const query = searchParams ? await searchParams : {};
  const [problems, cows] = await Promise.all([
    apiDataOr<ProblemRow[]>("/api/v1/worker", { view: "problems" }, []),
    apiDataOr<HerdCow[]>("/api/v1/worker", { view: "herd" }, []),
  ]);

  return (
    <WorkerMain>
      <ProblemsBoard
        problems={problems}
        cows={cows}
        userId={me.user.id}
        canResolveAny={hasPermission(me, "task.verify")}
        saved={query.saved === "1"}
        error={query.error?.startsWith("errors.") ? query.error : null}
      />
    </WorkerMain>
  );
}
