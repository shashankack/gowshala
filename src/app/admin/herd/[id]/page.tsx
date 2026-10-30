import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { CowProfileView } from "@/features/worker/cow-profile";
import { getTranslator } from "@/i18n/server";
import { requireOwnerPage } from "@/server/owner/guard";
import { getCowProfile } from "@/server/worker/service";

export const revalidate = 0;

export default async function OwnerCowPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ error?: string; saved?: string }>;
}) {
  await requireOwnerPage();
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const t = await getTranslator();
  const profile = await getCowProfile(id);
  if (!profile) {
    return (
      <>
        <OwnerBackBar title={t("owner.livestock.title")} href="/admin/herd" />
        <OwnerMain>
          <p className="text-sm text-[#5c675c]">{t("worker.scan.notFound")}</p>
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
