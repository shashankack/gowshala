import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { CowProfileView } from "@/features/worker/cow-profile";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData, apiDataOr } from "@/lib/api/data";
import type { CowProfile, ProblemRow } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function OwnerCowPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string; saved?: string }>;
}) {
  await requireOwnerMe();
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const t = await getTranslator();
  const [profile, problems] = await Promise.all([
    apiData<CowProfile | null>("/api/v1/worker", { view: "cow", id }),
    apiDataOr<ProblemRow[]>("/api/v1/worker", { view: "problems" }, []),
  ]);
  if (!profile) {
    return (
      <>
        <OwnerBackBar title={t("owner.livestock.title")} href="/admin/herd" />
        <OwnerMain>
          <p className="text-sm text-muted-foreground">{t("worker.scan.notFound")}</p>
        </OwnerMain>
      </>
    );
  }
  return (
    <>
      <OwnerBackBar title={profile.cow.name} href="/admin/herd" />
      <OwnerMain>
        <CowProfileView
          profile={profile}
          readOnly
          problems={problems
            .filter((problem) => problem.cowId === id && problem.status === "OPEN")
            .map((problem) => ({
              id: problem.id,
              title: t(`worker.ptype.${problem.type}`),
              detail: [problem.locationText, problem.note].filter(Boolean).join(" · "),
            }))}
          error={query.error?.startsWith("errors.") ? query.error : null}
          saved={query.saved ?? null}
        />
      </OwnerMain>
    </>
  );
}
