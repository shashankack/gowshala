import { redirect } from "next/navigation";

import { WorkerMain } from "@/components/worker/shell";
import { ProblemsBoard } from "@/features/worker/problems-board";
import { requirePermission, userHasPermission } from "@/server/permissions/check";
import { listHerd, listProblems } from "@/server/worker/service";

export const revalidate = 0;

export default async function EmployeeProblemsPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  let user;
  try {
    user = await requirePermission("task_instance.read");
  } catch {
    redirect("/login");
  }

  const query = searchParams ? await searchParams : {};
  let problems: Awaited<ReturnType<typeof listProblems>> = [];
  let cows: Awaited<ReturnType<typeof listHerd>> = [];
  try {
    [problems, cows] = await Promise.all([listProblems(), listHerd()]);
  } catch {
    problems = [];
    cows = [];
  }

  return (
    <WorkerMain>
      <ProblemsBoard
        problems={problems}
        cows={cows}
        userId={user.id}
        canResolveAny={await userHasPermission(user.id, "task.verify")}
        saved={query.saved === "1"}
        error={query.error?.startsWith("errors.") ? query.error : null}
      />
    </WorkerMain>
  );
}
