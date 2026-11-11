import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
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
        <p className="text-sm text-[#5c675c]">
          {t("owner.finance.rate")} ₹{data.milkRate} {t("owner.finance.perLitre")}
        </p>
        <p className="text-sm text-[#5c675c]">{t("owner.finance.note")}</p>
        {query.saved ? (
          <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("owner.settings.saved")}</p>
        ) : null}
        {query.error?.startsWith("errors.") ? (
          <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(query.error)}</p>
        ) : null}
        <form action={addOwnerExpenseAction} className="space-y-2 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <h2 className="font-semibold text-[#214b3a]">{t("owner.finance.addExpense")}</h2>
          <input name="description" required placeholder={t("owner.finance.expenseName")} className="h-12 w-full rounded-2xl border border-[#214b3a]/10 px-3" />
          <input name="amount" type="number" min="1" step="1" required className="h-12 w-full rounded-2xl border border-[#214b3a]/10 px-3" />
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("owner.settings.save")}
          </button>
        </form>
        <section className="rounded-[1.4rem] bg-[#fffdf7] p-4">
          <h2 className="font-semibold text-[#214b3a]">{t("owner.finance.milkByCow")}</h2>
          {data.milkByCow.length === 0 ? (
            <p className="mt-2 text-sm text-[#7c8775]">{t("owner.cow.noMilkYet")}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {data.milkByCow.map((row) => (
                <li key={row.cowId} className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#214b3a]">{row.name}</span>
                  <span>{row.litres.toFixed(1)} L</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </OwnerMain>
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.3rem] bg-[#fffdf7] px-3 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#7c8775]">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-[#214b3a]">{value}</p>
    </div>
  );
}
