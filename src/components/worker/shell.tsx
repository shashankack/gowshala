"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
import type { ComponentType } from "react";
import { GowshalaMark } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

const HIDE_BRAND = /\/employee\/(task\/|cows\/|settings|history|qr|scan|milk|finance)/;

export function WorkerChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/employee/today";
  const showBrand = !HIDE_BRAND.test(pathname);

  return (
    <div className="worker-app flex h-dvh max-w-[480px] flex-col overflow-hidden print:h-auto print:max-w-none print:overflow-visible">
      {showBrand ? <WorkerHeader /> : null}
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto print:h-auto print:overflow-visible">{children}</div>
      <WorkerNav />
    </div>
  );
}

function WorkerHeader() {
  const t = useT();

  return (
    <header className="flex w-full shrink-0 items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
      <Link href="/employee/today" className="flex min-w-0 items-center gap-2.5">
        <GowshalaMark className="size-11 shrink-0" />
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-xl font-semibold text-[#214b3a]">{t("common.brand")}</span>
          <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#7c8775]">
            {t("worker.tagline")}
          </span>
        </span>
      </Link>
      <Link
        href="/employee/settings"
        aria-label={t("worker.settings.title")}
        className="grid size-10 place-items-center rounded-full bg-white text-[#214b3a] shadow-sm"
      >
          <IconPerson className="size-5" />
      </Link>
    </header>
  );
}

const NAV = [
  { href: "/employee/today", key: "worker.nav.today", icon: IconHome, match: (path: string) => path.startsWith("/employee/today") || path.startsWith("/employee/history") },
  { href: "/employee/tasks", key: "worker.nav.tasks", icon: IconTasks, match: (path: string) => path.startsWith("/employee/tasks") || path.startsWith("/employee/task/") },
] as const;

export function WorkerNav() {
  const t = useT();
  const pathname = usePathname() ?? "/employee/today";

  return (
    <nav className="relative z-40 shrink-0 overflow-visible border-t border-[#214b3a]/10 bg-[#f7f3ea] print:hidden">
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
        <Link href="/employee/scan" className="-mt-7 flex flex-col items-center gap-1 text-[#214b3a]" aria-label={t("worker.nav.scan")}>
          <span className="grid size-16 place-items-center rounded-full bg-[#214b3a] text-[#fffdf7] shadow-[0_8px_20px_rgba(33,75,58,0.35)] ring-4 ring-[#f6f0e4]">
            <IconScan className="size-7" strokeWidth={2.15} />
          </span>
          <span className="mt-0.5 text-xs font-semibold">{t("worker.nav.scan")}</span>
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
        "flex flex-col items-center gap-1 py-2 text-[11px] font-semibold",
        active ? "text-[#214b3a]" : "text-[#7c8775]",
      )}
    >
      <Icon className="size-6" filled={active} strokeWidth={active ? 2.1 : 1.85} />
      {label}
    </Link>
  );
}

export function BackBar({ title, href = "/employee/today" }: { title: string; href?: string }) {
  return (
    <div className="flex w-full items-center gap-3 px-4 pb-2 pt-4">
      <Link
        href={href}
        className="grid size-10 place-items-center rounded-full bg-white text-lg text-[#214b3a] shadow-sm"
        aria-label={title}
      >
        <IconBack className="size-5" />
      </Link>
      <h1 className="font-display text-2xl font-semibold text-[#214b3a]">{title}</h1>
    </div>
  );
}

export function WorkerMain({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full flex-col gap-4 px-4 pb-6 pt-2">{children}</main>;
}
