"use client";

import { useCallback, useMemo, useState } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusAlert } from "@/components/ui/status-alert";
import { PersonForm } from "@/features/employees/forms";
import type { Person } from "@/features/employees/types";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatPhone(phone: string | null) {
  const digits = (phone ?? "").replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : digits;
  if (ten.length !== 10) return phone;
  return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
}

export function PeopleBoard({
  people,
  canCreate,
  canUpdate,
}: {
  people: Person[];
  canCreate: boolean;
  canUpdate: boolean;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const finish = useCallback((message: string) => {
    setAdding(false);
    setEditing(null);
    setNotice(message || null);
  }, []);

  const activeCount = people.filter((person) => person.employmentStatus !== "INACTIVE").length;
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return people.filter((person) => {
      const inactive = person.employmentStatus === "INACTIVE";
      if (filter === "active" && inactive) return false;
      if (filter === "inactive" && !inactive) return false;
      if (!needle) return true;
      return [person.displayName, person.employeeCode, person.phone, person.team]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [people, query, filter]);

  const filters = [
    { id: "all" as const, label: t("admin.employees.filterAll") },
    { id: "active" as const, label: t("admin.employees.filterActive") },
    { id: "inactive" as const, label: t("admin.employees.filterInactive") },
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("admin.employees.eyebrow")}
        title={t("admin.employees.title")}
        description={t("admin.employees.activeSummary", { active: activeCount, total: people.length })}
        actions={
          canCreate ? (
            <Button type="button" onClick={() => { setNotice(null); setAdding(true); }}>
              {t("admin.employees.addEmployeeHeading")}
            </Button>
          ) : null
        }
      />

      {notice ? <StatusAlert tone="success">{notice}</StatusAlert> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("admin.employees.searchPlaceholder")}
          aria-label={t("admin.employees.searchPlaceholder")}
          className="sm:max-w-sm"
        />
        <div className="flex gap-1 rounded-xl bg-secondary p-1">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition",
                filter === item.id && "bg-card text-foreground shadow-xs",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {people.length === 0 ? (
        <EmptyState title={t("admin.employees.emptyTitle")} hint={t("admin.employees.emptyHint")} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("admin.employees.emptySearchTitle")} hint={t("admin.employees.emptySearchHint")} />
      ) : (
        <ul className="grid gap-3">
          {visible.map((person) => {
            const inactive = person.employmentStatus === "INACTIVE";
            const roleKey =
              person.role === "ADMIN"
                ? "forms.employee.roleAdmin"
                : person.role === "SUPERVISOR"
                  ? "forms.employee.roleSupervisor"
                  : "forms.employee.roleEmployee";
            return (
              <li
                key={person.profileId}
                className={cn(
                  "flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3.5",
                  inactive && "opacity-70",
                )}
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 font-display text-sm font-semibold text-primary">
                  {initials(person.displayName) || "•"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{person.displayName}</p>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.7rem] font-semibold text-secondary-foreground">
                      {person.employeeCode}
                    </span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.7rem] font-semibold text-primary">
                      {t(roleKey)}
                    </span>
                    {inactive ? (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[0.7rem] font-semibold text-muted-foreground">
                        {t("common.inactive")}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {[formatPhone(person.phone), person.team].filter(Boolean).join(" · ") || t("admin.employees.noDetails")}
                  </p>
                </div>
                {canUpdate ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => { setNotice(null); setEditing(person); }}
                  >
                    {t("common.edit")}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col overflow-hidden sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{t("admin.employees.addEmployeeHeading")}</DialogTitle>
            <DialogDescription>{t("admin.employees.addHint")}</DialogDescription>
          </DialogHeader>
          {adding ? <PersonForm onDone={finish} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col overflow-hidden sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{t("admin.employees.editHeading")}</DialogTitle>
            <DialogDescription>
              {editing ? `${editing.employeeCode} · ${editing.displayName}` : ""}
            </DialogDescription>
          </DialogHeader>
          {editing ? <PersonForm key={editing.profileId} person={editing} onDone={finish} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
