"use client";

import Link from "next/link";
import { useState } from "react";

import { recordPaymentAction, recordSaleAction } from "@/features/owner/actions";
import { useT } from "@/i18n/locale-provider";
import { rupees } from "@/lib/formatting/money";
import type { LedgerBuyer } from "@/server/owner/service";

export function LedgerPanel({
  buyers,
  outstanding,
  milkRate,
  saved,
  error,
}: {
  buyers: LedgerBuyer[];
  outstanding: number;
  milkRate: number;
  saved?: string | null;
  error?: string | null;
}) {
  const t = useT();
  const [mode, setMode] = useState<"sale" | "payment">("sale");

  return (
    <div className="space-y-4">
      <section className="rounded-[1.4rem] bg-[#fffdf7] p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#7c8775]">{t("owner.ledger.outstanding")}</p>
        <p className="mt-1 font-display text-4xl font-semibold text-[#214b3a]">{rupees(outstanding)}</p>
      </section>
      {saved ? <p className="rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm font-semibold text-[#214b3a]">{t("owner.settings.saved")}</p> : null}
      {error ? <p className="rounded-2xl bg-[#fde8e4] px-4 py-3 text-sm text-[#8a2e1b]">{t(error)}</p> : null}
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode("sale")} className={mode === "sale" ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]" : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"}>
          {t("owner.ledger.recordSale")}
        </button>
        <button type="button" onClick={() => setMode("payment")} className={mode === "payment" ? "rounded-full bg-[#214b3a] px-4 py-2 text-sm font-semibold text-[#fffdf7]" : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#214b3a]"}>
          {t("owner.ledger.recordPayment")}
        </button>
      </div>
      {mode === "sale" ? (
        <form action={recordSaleAction} className="space-y-3 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <Field id="sale-buyer" name="buyer" label={t("owner.ledger.buyer")} placeholder={t("owner.ledger.buyerPlaceholder")} />
          <Field id="sale-litres" name="litres" label={t("owner.ledger.litres")} type="number" step="0.1" />
          <Field id="sale-rate" name="rate" label={t("owner.ledger.rate")} type="number" step="0.1" defaultValue={String(milkRate)} />
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">{t("owner.ledger.save")}</button>
        </form>
      ) : (
        <form action={recordPaymentAction} className="space-y-3 rounded-[1.4rem] bg-[#fffdf7] p-4">
          <Field id="pay-buyer" name="buyer" label={t("owner.ledger.buyer")} placeholder={t("owner.ledger.buyerPlaceholder")} />
          <Field id="pay-amount" name="amount" label={t("owner.ledger.amount")} type="number" step="1" />
          <button type="submit" className="h-12 w-full rounded-full bg-[#214b3a] font-semibold text-[#fffdf7]">{t("owner.ledger.save")}</button>
        </form>
      )}
      {buyers.length === 0 ? (
        <p className="text-sm text-[#7c8775]">{t("owner.ledger.none")}</p>
      ) : (
        <ul className="space-y-2">
          {buyers.map((buyer) => (
            <li key={buyer.id}>
              <Link href={`/admin/ledger/${buyer.id}`} className="block rounded-[1.3rem] bg-[#fffdf7] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#214b3a]">{buyer.name}</p>
                  <p className="font-semibold text-[#214b3a]">{buyer.balance <= 0 ? t("owner.ledger.allPaid") : rupees(buyer.balance)}</p>
                </div>
                <p className="mt-1 text-sm text-[#5c675c]">
                  {t("owner.ledger.sold")} {rupees(buyer.sold)} · {t("owner.ledger.received")} {rupees(buyer.received)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({
  id,
  name,
  label,
  placeholder,
  type = "text",
  step,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  step?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#214b3a]" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        step={step}
        required
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="mt-1 h-12 w-full rounded-2xl border border-[#214b3a]/10 bg-white px-3"
      />
    </div>
  );
}
