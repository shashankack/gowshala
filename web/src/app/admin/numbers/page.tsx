import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { StatusAlert } from "@/components/ui/status-alert";
import { addOwnerExpenseAction } from "@/features/owner/actions";
import { getTranslator } from "@/i18n/server";
import { rupees } from "@/lib/formatting/money";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";
import type { OwnerDashboard } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function NumbersPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireOwnerMe();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const data = await apiData<OwnerDashboard>("/api/v1/owner", { view: "dashboard" });

  return (
    <>
      <OwnerBackBar title={t("owner.numbers.title")} />
      <OwnerMain>
        <section className="grid grid-cols-2 gap-3">
          <Tile label={t("owner.numbers.milk")} value={`${data.litres.toFixed(1)} L`} />
          <Tile label={t("owner.numbers.income")} value={rupees(data.income)} />
          <Tile label={t("owner.numbers.expenses")} value={rupees(data.expenses)} />
          <Tile label={t("owner.numbers.balance")} value={rupees(data.balance)} />
        </section>
        <p className="text-sm text-muted-foreground">
          {t("owner.finance.rate")} ₹{data.milkRate} {t("owner.finance.perLitre")}
        </p>
        <p className="text-sm text-muted-foreground">{t("owner.finance.note")}</p>
        {query.saved ? <StatusAlert tone="success">{t("owner.settings.saved")}</StatusAlert> : null}
        {query.error?.startsWith("errors.") ? (
          <StatusAlert tone="error">{t(query.error)}</StatusAlert>
        ) : null}
        <Card className="p-4">
          <form action={addOwnerExpenseAction} className="space-y-2">
            <h2 className="font-semibold text-primary">{t("owner.finance.addExpense")}</h2>
            <Input name="description" required placeholder={t("owner.finance.expenseName")} />
            <Input name="amount" type="number" min="1" step="1" required />
            <Button type="submit" size="lg" className="w-full">
              {t("owner.settings.save")}
            </Button>
          </form>
        </Card>
        <Card className="gap-2 p-4">
          <h2 className="font-semibold text-primary">{t("owner.finance.milkByCow")}</h2>
          {data.milkByCow.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("owner.cow.noMilkYet")}</p>
          ) : (
            <ul className="space-y-2">
              {data.milkByCow.map((row, index) => (
                <li key={row.cowId}>
                  {index > 0 ? <Separator className="mb-2" /> : null}
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-primary">{row.name}</span>
                    <span>{row.litres.toFixed(1)} L</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </OwnerMain>
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="gap-0 px-3 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-primary">{value}</p>
    </Card>
  );
}
