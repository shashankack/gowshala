import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { BackBar, WorkerMain } from "@/components/worker/shell";
import { qrSvg } from "@/lib/qr/svg";
import { getTranslator } from "@/i18n/server";
import { requirePermission } from "@/server/permissions/check";
import { listHerd } from "@/server/worker/service";

export const revalidate = 0;

export default async function QrSheetPage() {
  try {
    await requirePermission("cow.read");
  } catch {
    redirect("/login");
  }

  const t = await getTranslator();
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const proto = headerList.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : "";
  const cows = await listHerd();

  return (
    <>
      <BackBar title={t("worker.qr.title")} href="/employee/settings" />
      <WorkerMain>
        <p className="text-sm text-[#5c675c]">{t("worker.qr.hint")}</p>
        <div className="grid grid-cols-2 gap-3 print:grid-cols-3">
          {cows.map((cow) => {
            const tag = cow.tag ?? cow.internalCode;
            const payload = origin ? `${origin}/employee/cows/tag/${encodeURIComponent(tag)}` : tag;
            return (
              <article key={cow.id} className="rounded-2xl bg-[#fffdf7] p-3 text-center">
                <div dangerouslySetInnerHTML={{ __html: qrSvg(payload, 140) }} />
                <p className="mt-2 font-semibold text-[#214b3a]">{cow.name}</p>
                <p className="text-xs text-[#7c8775]">{tag}</p>
              </article>
            );
          })}
        </div>
      </WorkerMain>
    </>
  );
}
