import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { problemImage, shortDate } from "@/features/worker/format";
import { resolveProblemAction } from "@/features/worker/actions";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { ProblemRow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerProblemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwnerMe();
  const { id } = await params;
  const t = await getTranslator();
  const problem = await apiData<ProblemRow | null>("/api/v1/owner", { view: "problem", id });
  if (!problem) {
    return (
      <>
        <OwnerBackBar title={t("owner.problems.title")} href="/admin/problems" />
        <OwnerMain>
          <p className="text-sm text-muted-foreground">{t("errors.worker.notFound")}</p>
        </OwnerMain>
      </>
    );
  }
  return (
    <>
      <OwnerBackBar title={t("owner.problems.title")} href="/admin/problems" />
      <OwnerMain>
        <Card className="gap-0 overflow-hidden py-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={problemImage(problem.type)} alt="" className="h-40 w-full object-cover" />
          <div className="space-y-3 p-4">
            <p className="text-xs text-muted-foreground">{shortDate(problem.createdAt)}</p>
            <h1 className="font-display text-3xl text-primary">{t(`worker.ptype.${problem.type}`)}</h1>
            <p className="text-sm text-muted-foreground">
              {t("owner.problems.reportedBy")} {problem.reporterName}
              {problem.locationText ? ` · ${problem.locationText}` : ""}
            </p>
            {problem.cowName ? (
              <p className="text-sm font-semibold text-primary">
                {t("owner.problem.aboutCow")}: {problem.cowName}
              </p>
            ) : null}
            {problem.note ? <p className="text-sm leading-relaxed text-foreground">{problem.note}</p> : null}
            {problem.photoKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" src={`/api/v1/media?key=${encodeURIComponent(problem.photoKey)}`} className="h-48 w-full rounded-2xl object-cover" />
            ) : null}
            {problem.status === "OPEN" ? (
              <form action={resolveProblemAction}>
                <input type="hidden" name="problemId" value={problem.id} />
                <input type="hidden" name="returnTo" value={`/admin/problems/${problem.id}`} />
                <Button type="submit" size="lg" className="w-full">
                  {t("worker.problem.markResolved")}
                </Button>
              </form>
            ) : (
              <p className="text-sm font-semibold text-primary">{t("owner.problems.resolved")}</p>
            )}
          </div>
        </Card>
      </OwnerMain>
    </>
  );
}
