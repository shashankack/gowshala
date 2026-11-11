"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { recordPaymentAction, recordSaleAction } from "@/features/owner/actions";
import { useT } from "@/i18n/locale-provider";
import { rupees } from "@/lib/formatting/money";
import type { LedgerBuyer } from "@/types/domain";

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
      <Card className="gap-0 rounded-[1.4rem] p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("owner.ledger.outstanding")}</p>
        <p className="mt-1 font-display text-4xl font-semibold text-primary">{rupees(outstanding)}</p>
      </Card>
      {saved ? <StatusAlert tone="success">{t("owner.settings.saved")}</StatusAlert> : null}
      {error ? <StatusAlert tone="error">{t(error)}</StatusAlert> : null}
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={mode === "sale" ? "default" : "outline"}
          className="rounded-full"
          onClick={() => setMode("sale")}
        >
          {t("owner.ledger.recordSale")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "payment" ? "default" : "outline"}
          className="rounded-full"
          onClick={() => setMode("payment")}
        >
          {t("owner.ledger.recordPayment")}
        </Button>
      </div>
      {mode === "sale" ? (
        <Card className="rounded-[1.4rem] p-4">
          <form action={recordSaleAction} className="space-y-3">
            <Field id="sale-buyer" name="buyer" label={t("owner.ledger.buyer")} placeholder={t("owner.ledger.buyerPlaceholder")} />
            <Field id="sale-litres" name="litres" label={t("owner.ledger.litres")} type="number" step="0.1" />
            <Field id="sale-rate" name="rate" label={t("owner.ledger.rate")} type="number" step="0.1" defaultValue={String(milkRate)} />
            <Button type="submit" size="lg" className="w-full">{t("owner.ledger.save")}</Button>
          </form>
        </Card>
      ) : (
        <Card className="rounded-[1.4rem] p-4">
          <form action={recordPaymentAction} className="space-y-3">
            <Field id="pay-buyer" name="buyer" label={t("owner.ledger.buyer")} placeholder={t("owner.ledger.buyerPlaceholder")} />
            <Field id="pay-amount" name="amount" label={t("owner.ledger.amount")} type="number" step="1" />
            <Button type="submit" size="lg" className="w-full">{t("owner.ledger.save")}</Button>
          </form>
        </Card>
      )}
      {buyers.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("owner.ledger.none")}</p>
      ) : (
        <ul className="space-y-2">
          {buyers.map((buyer) => (
            <li key={buyer.id}>
              <Link href={`/admin/ledger/${buyer.id}`} className="block">
                <Card className="rounded-[1.3rem] py-0">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-primary">{buyer.name}</p>
                      <p className="font-semibold text-primary">{buyer.balance <= 0 ? t("owner.ledger.allPaid") : rupees(buyer.balance)}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("owner.ledger.sold")} {rupees(buyer.sold)} · {t("owner.ledger.received")} {rupees(buyer.received)}
                    </p>
                  </CardContent>
                </Card>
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
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        type={type}
        step={step}
        required
        placeholder={placeholder}
        defaultValue={defaultValue}
      />
    </div>
  );
}
