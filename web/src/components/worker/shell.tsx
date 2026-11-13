"use client";

import { ClipboardList, House, PawPrint, ScanLine, TriangleAlert } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";

import { IconBack, IconPerson } from "@/components/icons";
import { GowshalaMark } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

const HIDE_BRAND = /\/employee\/(task\/|cows\/|settings|history|qr|scan|milk|finance)/;

export function WorkerChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/employee/today";
  const showBrand = !HIDE_BRAND.test(pathname);

  return (
    <div className="worker-app fixed inset-0 flex flex-col overflow-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))] print:static print:inset-auto print:h-auto print:overflow-visible">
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

type TabIcon = ComponentType<{ className?: string; strokeWidth?: number }>;

const NAV: {
  href: string;
  key: string;
  icon: TabIcon;
  match: (path: string) => boolean;
}[] = [
  {
    href: "/employee/today",
    key: "worker.nav.today",
    icon: House,
    match: (path) => path.startsWith("/employee/today") || path.startsWith("/employee/history"),
  },
  {
    href: "/employee/tasks",
    key: "worker.nav.tasks",
    icon: ClipboardList,
    match: (path) => path.startsWith("/employee/tasks") || path.startsWith("/employee/task/"),
  },
  {
    href: "/employee/cows",
    key: "worker.nav.cows",
    icon: PawPrint,
    match: (path) => path.startsWith("/employee/cows"),
  },
  {
    href: "/employee/problems",
    key: "worker.nav.problems",
    icon: TriangleAlert,
    match: (path) => path.startsWith("/employee/problems"),
  },
];

export function WorkerNav() {
  const t = useT();
  const pathname = usePathname() ?? "/employee/today";

  const [today, tasks, herd, problems] = NAV;

  const onScan = pathname.startsWith("/employee/scan");

  return (
    <nav className="mx-auto w-full max-w-xl shrink-0 px-3 pb-[max(0.7rem,env(safe-area-inset-bottom))] pt-2 print:hidden">
      <div className="grid grid-cols-5 gap-1 rounded-[1.75rem] bg-card/95 p-1.5 shadow-[0_18px_40px_-20px_hsl(153_28%_12%/0.5)] ring-1 ring-foreground/10 backdrop-blur-xl">
        {[today, tasks].map((item) => (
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
          aria-label={t("worker.nav.scan")}
          className={cn(
            "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[1.25rem] px-1 py-2 text-[0.62rem] font-bold leading-none",
            onScan ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
          )}
        >
          <ScanButtonIcon />
          <span className="max-w-full truncate">{t("worker.nav.scan")}</span>
        </Link>
        {[herd, problems].map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            label={t(item.key)}
            active={item.match(pathname)}
            icon={item.icon}
          />
        ))}
      </div>
    </nav>
  );
}

function ScanButtonIcon() {
  const { pending } = useLinkStatus();
  return <ScanLine className={cn("size-5", pending && "opacity-60")} strokeWidth={2.25} />;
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
  icon: TabIcon;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[1.25rem] px-1 py-2 text-[0.62rem] font-semibold leading-none",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
      )}
    >
      <WorkerNavIcon active={active} icon={Icon} />
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}

function WorkerNavIcon({ active, icon: Icon }: { active: boolean; icon: TabIcon }) {
  const { pending } = useLinkStatus();
  return (
    <Icon className={cn("size-5", pending && "opacity-50")} strokeWidth={active ? 2.25 : 1.75} />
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
