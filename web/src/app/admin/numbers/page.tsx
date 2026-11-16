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
        <section className="rounded-[1.4rem] bg-primary p-5 text-primary-foreground">
          <p className="text-sm text-primary-foreground/75">{t("owner.numbers.balance")}</p>
          <p className="mt-1 font-display text-5xl font-semibold">{rupees(data.balance)}</p>
          <div className="mt-4 flex gap-6">
            <div>
              <p className="text-xs text-primary-foreground/70">{t("owner.numbers.income")}</p>
              <p className="text-lg font-semibold">{rupees(data.income)}</p>
            </div>
            <div>
              <p className="text-xs text-primary-foreground/70">{t("owner.numbers.expenses")}</p>
              <p className="text-lg font-semibold">− {rupees(data.expenses)}</p>
            </div>
          </div>
        </section>
        <div className="flex items-center justify-between rounded-[1.4rem] bg-card px-4 py-3 ring-1 ring-foreground/10">
          <div>
            <p className="text-sm text-muted-foreground">{t("owner.finance.rate")}</p>
            <p className="font-semibold text-primary">
              {rupees(data.milkRate)} / {t("owner.finance.perLitre")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">{t("owner.numbers.milk")}</p>
            <p className="font-semibold text-primary">{data.litres.toFixed(1)} L</p>
          </div>
        </div>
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
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0">
                      <span className="block font-semibold text-primary">{row.name}</span>
                      <span className="text-muted-foreground">{row.litres.toFixed(1)} L</span>
                    </span>
                    <span className="font-semibold text-primary">{rupees(row.litres * data.milkRate)}</span>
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
