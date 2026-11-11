import { OwnerBackBar, OwnerMain } from "@/components/owner/shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusAlert } from "@/components/ui/status-alert";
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
        <p className="text-sm text-muted-foreground">{t("owner.fodder.subtitle")}</p>
        {query.saved ? <StatusAlert tone="success">{t("owner.settings.saved")}</StatusAlert> : null}
        {query.error?.startsWith("errors.") ? (
          <StatusAlert tone="error">{t(query.error)}</StatusAlert>
        ) : null}
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="gap-2 p-4">
                <form action={saveFodderAction} className="space-y-2">
                  <input type="hidden" name="id" value={item.id} />
                  <Input name="name" defaultValue={item.name} className="font-semibold" />
                  <div className="grid grid-cols-3 gap-2">
                    <Input name="quantity" type="number" step="0.1" defaultValue={item.quantity} />
                    <Input name="unit" defaultValue={item.unit} />
                    <Input name="daysLeft" type="number" defaultValue={item.daysLeft} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.daysLeft <= 3 ? t("owner.fodder.low") : t("owner.fodder.inStock")} · {item.daysLeft}{" "}
                    {t("owner.fodder.days")}
                  </p>
                  <Button type="submit" size="lg" className="w-full">
                    {t("owner.settings.save")}
                  </Button>
                </form>
                <form action={removeFodderAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <Button type="submit" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                    {t("common.delete")}
                  </Button>
                </form>
              </Card>
            </li>
          ))}
        </ul>
        <Card className="p-4">
          <form action={saveFodderAction} className="space-y-2">
            <h2 className="font-semibold text-primary">{t("owner.fodder.manage")}</h2>
            <Input name="name" required placeholder={t("owner.fodder.title")} />
            <div className="grid grid-cols-3 gap-2">
              <Input name="quantity" type="number" step="0.1" defaultValue="0" />
              <Input name="unit" defaultValue="kg" />
              <Input name="daysLeft" type="number" defaultValue="7" />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {t("owner.settings.save")}
            </Button>
          </form>
        </Card>
      </OwnerMain>
    </>
  );
}
