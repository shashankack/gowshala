import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Card } from "@/components/ui/card";
import { shortDate } from "@/features/worker/format";
import { getTranslator } from "@/i18n/server";
import { rupees } from "@/lib/formatting/money";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

type LedgerEntry = {
  id: string;
  kind: string;
  amount: number;
  litres: number | null;
  rate: number | null;
  recordedAt: string;
};
type LedgerBuyerDetail = {
  id: string;
  name: string;
  sold: number;
  received: number;
  balance: number;
  entries: LedgerEntry[];
};

export const dynamic = "force-dynamic";

export default async function LedgerBuyerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwnerMe();
  const { id } = await params;
  const t = await getTranslator();
  const buyer = await apiData<LedgerBuyerDetail | null>("/api/v1/owner", { view: "ledgerBuyer", id });
  if (!buyer) {
    return (
      <>
        <OwnerBackBar title={t("owner.ledger.title")} href="/admin/ledger" />
        <OwnerMain>
          <p className="text-sm text-muted-foreground">{t("owner.ledger.none")}</p>
        </OwnerMain>
      </>
    );
  }
  return (
    <>
      <OwnerBackBar title={buyer.name} href="/admin/ledger" />
      <OwnerMain>
        <Card className="gap-0 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("owner.ledger.balance")}</p>
          <p className="mt-1 font-display text-4xl text-primary">
            {buyer.balance <= 0 ? t("owner.ledger.allPaid") : rupees(buyer.balance)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("owner.ledger.sold")} {rupees(buyer.sold)} · {t("owner.ledger.received")} {rupees(buyer.received)}
          </p>
        </Card>
        <h2 className="font-display text-2xl text-primary">{t("owner.ledger.history")}</h2>
        <ul className="space-y-2">
          {buyer.entries.map((entry) => (
            <li key={entry.id}>
              <Card className="gap-0 px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-primary">
                    {entry.kind === "SALE" ? t("owner.ledger.sale") : t("owner.ledger.payment")}
                  </p>
                  <p className="font-semibold text-primary">{rupees(entry.amount)}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {shortDate(entry.recordedAt)}
                  {entry.kind === "SALE" ? ` · ${entry.litres} L × ₹${entry.rate}` : ""}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </OwnerMain>
    </>
  );
}
