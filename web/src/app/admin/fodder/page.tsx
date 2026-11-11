import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { removeFodderAction, saveFodderAction } from "@/features/owner/actions";
import { getTranslator } from "@/i18n/server";
import { requireOwnerMe } from "@/lib/api/auth";
import { apiData } from "@/lib/api/data";

type FodderItem = { id: string; name: string; quantity: number; unit: string; daysLeft: number };

export const dynamic = "force-dynamic";

export default async function FodderPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireOwnerMe();
  const t = await getTranslator();
  const query = searchParams ? await searchParams : {};
  const items = await apiData<FodderItem[]>("/api/v1/owner", { view: "fodder" });

  return (
    <>
      <OwnerBackBar title={t("owner.fodder.title")} />
      <OwnerMain>
        <p className="text-sm text-[#5c675c]">{t("owner.fodder.subtitle")}</p>
        {query.saved ? (
          <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("owner.settings.saved")}</p>
        ) : null}
        {query.error?.startsWith("errors.") ? (
          <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(query.error)}</p>
        ) : null}
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-[1.3rem] bg-[#fffdf7] p-4">
              <form action={saveFodderAction} className="space-y-2">
                <input type="hidden" name="id" value={item.id} />
                <input name="name" defaultValue={item.name} className="h-11 w-full rounded-2xl border border-[#214b3a]/10 px-3 font-semibold" />
                <div className="grid grid-cols-3 gap-2">
                  <input name="quantity" type="number" step="0.1" defaultValue={item.quantity} className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
                  <input name="unit" defaultValue={item.unit} className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
                  <input name="daysLeft" type="number" defaultValue={item.daysLeft} className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
                </div>
                <p className="text-xs text-[#7c8775]">
                  {item.daysLeft <= 3 ? t("owner.fodder.low") : t("owner.fodder.inStock")} · {item.daysLeft} {t("owner.fodder.days")}
                </p>
                <div className="flex gap-2">
                  <button type="submit" className="h-10 flex-1 rounded-full bg-[#214b3a] text-sm font-semibold text-[#fffdf7]">
                    {t("owner.settings.save")}
                  </button>
                </div>
              </form>
              <form action={removeFodderAction} className="mt-2">
                <input type="hidden" name="id" value={item.id} />
                <button type="submit" className="text-xs font-semibold text-[#a33b24]">
                  {t("common.delete")}
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={saveFodderAction} className="space-y-2 rounded-[1.3rem] bg-[#fffdf7] p-4">
          <h2 className="font-semibold text-[#214b3a]">{t("owner.fodder.manage")}</h2>
          <input name="name" required placeholder={t("owner.fodder.title")} className="h-11 w-full rounded-2xl border border-[#214b3a]/10 px-3" />
          <div className="grid grid-cols-3 gap-2">
            <input name="quantity" type="number" step="0.1" defaultValue="0" className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
            <input name="unit" defaultValue="kg" className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
            <input name="daysLeft" type="number" defaultValue="7" className="h-11 rounded-2xl border border-[#214b3a]/10 px-3" />
          </div>
          <button type="submit" className="h-11 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">
            {t("owner.settings.save")}
          </button>
        </form>
      </OwnerMain>
    </>
  );
}
