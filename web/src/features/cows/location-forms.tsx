"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusAlert } from "@/components/ui/status-alert";
import { createLocationAction, type FormState } from "@/app/admin/locations/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CreateLocationForm() {
  const t = useT();
  const [state, action, pending] = useActionState(createLocationAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="name">{t("forms.location.nameLabel")}</Label>
        <Input id="name" name="name" required placeholder={t("forms.location.namePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="code">{t("forms.location.codeOptionalLabel")}</Label>
        <Input id="code" name="code" placeholder={t("forms.location.codePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">{t("forms.location.noteOptionalLabel")}</Label>
        <Input id="description" name="description" placeholder={t("forms.location.notePlaceholder")} />
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.location.submitAddLocation")}
      </Button>
    </form>
  );
}
