import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { LedgerPanel } from "@/features/owner/ledger-form";
import { getTranslator } from "@/i18n/server";
import { afterGate, requireOwnerMe } from "@/lib/api/auth";
import { apiGet } from "@/lib/api/client";
import { apiData } from "@/lib/api/data";
import type { LedgerBuyer } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function LedgerPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  const ledgerPromise = afterGate(
    requireOwnerMe(),
    Promise.all([
      apiGet<{ summary?: unknown; buyers: LedgerBuyer[] }>("/api/v1/owner", { view: "ledger" }),
      apiData<{ milkRatePerLitre: number }>("/api/v1/owner", { view: "settings" }),
    ]),
  );
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const [ledger, farm] = await ledgerPromise;
  const outstanding = ledger.buyers.reduce((sum, buyer) => sum + Math.max(0, buyer.balance), 0);

  return (
    <>
      <OwnerBackBar title={t("owner.ledger.title")} />
      <OwnerMain>
        <LedgerPanel
          buyers={ledger.buyers}
          outstanding={outstanding}
          milkRate={farm.milkRatePerLitre}
          saved={query.saved ?? null}
          error={query.error?.startsWith("errors.") ? query.error : null}
        />
      </OwnerMain>
    </>
  );
}
