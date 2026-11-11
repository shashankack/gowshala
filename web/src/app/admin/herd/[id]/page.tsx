import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { CowProfileView } from "@/features/worker/cow-profile";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { CowProfile } from "@/types/domain";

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
  const profile = await apiData<CowProfile | null>("/api/v1/worker", { view: "cow", id });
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
          error={query.error?.startsWith("errors.") ? query.error : null}
          saved={query.saved ?? null}
        />
      </OwnerMain>
    </>
  );
}
