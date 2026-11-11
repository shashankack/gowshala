"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

import {
  IconAlert,
  IconBack,
  IconCow,
  IconHome,
  IconPerson,
  IconScan,
  IconTasks,
  type IconProps,
} from "@/components/icons";
import { GowshalaMark } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

const HIDE_BRAND = /\/employee\/(task\/|cows\/|settings|history|qr|scan|milk|finance)/;

export function WorkerChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/employee/today";
  const showBrand = !HIDE_BRAND.test(pathname);

  return (
    <div className="worker-app flex min-h-dvh flex-col bg-[hsl(var(--background))] text-[hsl(var(--foreground))] print:h-auto print:overflow-visible">
      {showBrand ? <WorkerHeader /> : null}
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-x-hidden overflow-y-auto print:h-auto print:max-w-none print:overflow-visible">
        {children}
      </div>
      <WorkerNav />
    </div>
  );
}

function WorkerHeader() {
  const t = useT();

  return (
    <header className="mx-auto flex w-full max-w-xl shrink-0 items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
      <Link href="/employee/today" className="flex min-w-0 items-center gap-2.5">
        <GowshalaMark className="size-11 shrink-0" />
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-xl font-semibold text-primary">{t("common.brand")}</span>
          <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("worker.tagline")}
          </span>
        </span>
      </Link>
      <Link
        href="/employee/settings"
        aria-label={t("worker.settings.title")}
        className="grid size-10 place-items-center rounded-full bg-[hsl(var(--card))] text-primary shadow-sm"
      >
        <IconPerson className="size-5" />
      </Link>
    </header>
  );
}

const NAV = [
  {
    href: "/employee/today",
    key: "worker.nav.today",
    icon: IconHome,
    match: (path: string) => path.startsWith("/employee/today") || path.startsWith("/employee/history"),
  },
  {
    href: "/employee/tasks",
    key: "worker.nav.tasks",
    icon: IconTasks,
    match: (path: string) => path.startsWith("/employee/tasks") || path.startsWith("/employee/task/"),
  },
] as const;

export function WorkerNav() {
  const t = useT();
  const pathname = usePathname() ?? "/employee/today";

  return (
    <nav className="relative z-40 mx-auto w-full max-w-xl shrink-0 overflow-visible border-t border-primary/10 bg-[hsl(var(--card))] print:hidden">
      <div className="grid grid-cols-5 items-end px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1">
        {NAV.slice(0, 2).map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            label={t(item.key)}
            active={item.match(pathname)}
            icon={item.icon}
          />
        ))}
        <Link
          href="/employee/scan"
          className="relative -mt-5 flex flex-col items-center justify-end"
          aria-label={t("worker.nav.scan")}
        >
          <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition hover:scale-[1.03]">
            <IconScan className="size-6" />
          </span>
          <span className="mt-1 text-[0.65rem] font-semibold text-primary">{t("worker.nav.scan")}</span>
        </Link>
        <NavLink
          href="/employee/cows"
          label={t("worker.nav.cows")}
          active={pathname.startsWith("/employee/cows")}
          icon={IconCow}
        />
        <NavLink
          href="/employee/problems"
          label={t("worker.nav.problems")}
          active={pathname.startsWith("/employee/problems")}
          icon={IconAlert}
        />
      </div>
    </nav>
  );
}

function NavLink({
  href,
  label,
  active,
  icon: Icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: ComponentType<IconProps>;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center gap-1 py-2 text-[0.65rem] font-semibold transition",
        active ? "text-primary" : "text-muted-foreground",
      )}
    >
      <Icon className="size-6" filled={active} strokeWidth={active ? 2.1 : 1.85} />
      {label}
    </Link>
  );
}

export function WorkerBackBar({ title, href = "/employee/today" }: { title: string; href?: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/92 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-xl items-center gap-2 px-4 py-3">
        <Link
          href={href}
          className="grid size-10 place-items-center rounded-full bg-secondary text-primary"
          aria-label={title}
        >
          <IconBack className="size-5" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold text-primary">{title}</h1>
      </div>
    </header>
  );
}

export function WorkerMain({ children }: { children: React.ReactNode }) {
  return <main className="flex w-full flex-1 flex-col gap-4 px-4 pb-8 pt-2">{children}</main>;
}
