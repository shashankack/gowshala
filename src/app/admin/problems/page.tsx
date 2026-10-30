import { OwnerMain } from "@/components/owner/shell";
import { OwnerProblems } from "@/features/owner/problems";
import { requireOwnerPage } from "@/server/owner/guard";
import { listProblems } from "@/server/worker/service";

export const revalidate = 0;

export default async function AdminProblemsPage() {
  await requireOwnerPage();
  let problems: Awaited<ReturnType<typeof listProblems>> = [];
  try {
    problems = await listProblems();
  } catch {
    problems = [];
  }
  return (
    <OwnerMain>
      <OwnerProblems problems={problems} />
    </OwnerMain>
  );
}
