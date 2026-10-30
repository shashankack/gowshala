import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { LedgerPanel } from "@/features/owner/ledger-form";
import { getTranslator } from "@/i18n/server";
import { requireOwnerPage } from "@/server/owner/guard";
import { getFarmSettings, getLedgerSummary } from "@/server/owner/service";

export const revalidate = 0;

export default async function LedgerPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireOwnerPage();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const [ledger, farm] = await Promise.all([getLedgerSummary(), getFarmSettings()]);

  return (
    <>
      <OwnerBackBar title={t("owner.ledger.title")} />
      <OwnerMain>
        <LedgerPanel
          buyers={ledger.buyers}
          outstanding={ledger.outstanding}
          milkRate={farm.milkRatePerLitre}
          saved={query.saved ?? null}
          error={query.error?.startsWith("errors.") ? query.error : null}
        />
      </OwnerMain>
    </>
  );
}
