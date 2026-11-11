"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StatusAlert } from "@/components/ui/status-alert";
import {
  changeTagAction,
  createCowAction,
  createGroupAction,
  type FormState,
} from "@/features/cows/actions";
import { useT } from "@/i18n/locale-provider";

const initial: FormState = {};

export function CreateCowForm({
  locations,
  groups,
}: {
  locations: { id: string; name: string }[];
  groups: { id: string; name: string }[];
}) {
  const t = useT();
  const [state, action, pending] = useActionState(createCowAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="internalCode">{t("forms.cow.farmIdLabel")}</Label>
        <Input id="internalCode" name="internalCode" required placeholder={t("forms.cow.farmIdPlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">{t("forms.cow.nameLabel")}</Label>
        <Input id="name" name="name" required placeholder={t("forms.cow.namePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tagNumber">{t("forms.cow.earTagOptionalLabel")}</Label>
        <Input id="tagNumber" name="tagNumber" placeholder={t("forms.cow.earTagPlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="breed">{t("forms.cow.breedOptionalLabel")}</Label>
        <Input id="breed" name="breed" placeholder={t("forms.cow.breedPlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="gender">{t("forms.cow.genderLabel")}</Label>
        <Select id="gender" name="gender" defaultValue="FEMALE">
          <option value="FEMALE">{t("forms.cow.genderFemale")}</option>
          <option value="MALE">{t("forms.cow.genderMale")}</option>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="locationId">{t("forms.cow.locationLabel")}</Label>
        <Select id="locationId" name="locationId" defaultValue="">
          <option value="">{t("common.skipForNow")}</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="groupId">{t("forms.cow.groupLabel")}</Label>
        <Select id="groupId" name="groupId" defaultValue="">
          <option value="">{t("common.skipForNow")}</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="lactationStatus">{t("forms.cow.lactationLabel")}</Label>
        <Select id="lactationStatus" name="lactationStatus" defaultValue="">
          <option value="">{t("common.skipForNow")}</option>
          <option value="LACTATING">{t("forms.cow.lactationLactating")}</option>
          <option value="DRY">{t("forms.cow.lactationDry")}</option>
          <option value="HEIFER">{t("forms.cow.lactationHeifer")}</option>
        </Select>
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.cow.submitAddCow")}
      </Button>
    </form>
  );
}

export function ChangeTagForm({ cowId, currentTag }: { cowId: string; currentTag: string | null }) {
  const t = useT();
  const [state, action, pending] = useActionState(changeTagAction, initial);

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="cowId" value={cowId} />
      <div className="space-y-1">
        <Label htmlFor={`tag-${cowId}`}>
          {currentTag
            ? t("forms.cow.changeTagWas", { tag: currentTag })
            : t("forms.cow.changeTagNone")}
        </Label>
        <Input
          id={`tag-${cowId}`}
          name="tagNumber"
          required
          className="w-40"
          placeholder={t("forms.cow.changeTagPlaceholder")}
        />
      </div>
      <Button type="submit" size="sm" disabled={pending} variant="outline">
        {t("forms.cow.replaceTag")}
      </Button>
      {state.error ? <StatusAlert tone="error" className="w-full">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="w-full">{state.success}</StatusAlert> : null}
    </form>
  );
}

export function CreateGroupForm() {
  const t = useT();
  const [state, action, pending] = useActionState(createGroupAction, initial);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="group-name">{t("forms.cow.groupNameLabel")}</Label>
        <Input id="group-name" name="name" required placeholder={t("forms.cow.groupNamePlaceholder")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="group-code">{t("forms.cow.groupCodeOptionalLabel")}</Label>
        <Input id="group-code" name="code" placeholder={t("forms.cow.groupCodePlaceholder")} />
      </div>
      {state.error ? <StatusAlert tone="error" className="sm:col-span-2">{state.error}</StatusAlert> : null}
      {state.success ? <StatusAlert tone="success" className="sm:col-span-2">{state.success}</StatusAlert> : null}
      <Button type="submit" disabled={pending} className="sm:col-span-2">
        {pending ? t("common.saving") : t("forms.cow.submitAddGroup")}
      </Button>
    </form>
  );
}
