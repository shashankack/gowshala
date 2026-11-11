"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Droplets,
  FileClock,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Menu,
  Milk,
  Users,
  X,
} from "lucide-react";

import {
  IconAlert,
  IconBack,
  IconCow,
  IconHome,
  IconPerson,
  IconTasks,
  type IconProps,
} from "@/components/icons";
import { GowshalaMark } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

type NavIcon = ComponentType<{ className?: string }>;

function CowNavIcon({ className }: { className?: string }) {
  return <IconCow className={className} />;
}

function PersonNavIcon({ className }: { className?: string }) {
  return <IconPerson className={className} />;
}

const SIDEBAR_LINKS: {
  href: string;
  labelKey: string;
  icon: NavIcon;
  match: (p: string) => boolean;
}[] = [
  { href: "/admin", labelKey: "owner.nav.home", icon: LayoutDashboard, match: (p) => p === "/admin" },
  { href: "/admin/board", labelKey: "owner.nav.tasks", icon: ClipboardList, match: (p) => p.startsWith("/admin/board") },
  { href: "/admin/herd", labelKey: "owner.nav.cows", icon: CowNavIcon, match: (p) => p.startsWith("/admin/herd") || p.startsWith("/admin/cows") },
  { href: "/admin/problems", labelKey: "owner.nav.problems", icon: AlertTriangle, match: (p) => p.startsWith("/admin/problems") },
  { href: "/admin/milk", labelKey: "nav.milk", icon: Milk, match: (p) => p.startsWith("/admin/milk") },
  { href: "/admin/finance", labelKey: "nav.finance", icon: IndianRupee, match: (p) => p.startsWith("/admin/finance") || p.startsWith("/admin/numbers") },
  { href: "/admin/employees", labelKey: "nav.employees", icon: Users, match: (p) => p.startsWith("/admin/employees") },
  { href: "/admin/tasks", labelKey: "nav.tasks", icon: ClipboardList, match: (p) => p.startsWith("/admin/tasks") },
  { href: "/admin/locations", labelKey: "nav.locations", icon: MapPin, match: (p) => p.startsWith("/admin/locations") },
  { href: "/admin/ledger", labelKey: "nav.ledger", icon: Droplets, match: (p) => p.startsWith("/admin/ledger") },
  { href: "/admin/reports", labelKey: "nav.reports", icon: BarChart3, match: (p) => p.startsWith("/admin/reports") },
  { href: "/admin/audit", labelKey: "nav.audit", icon: FileClock, match: (p) => p.startsWith("/admin/audit") },
];

function isOwnerTab(pathname: string) {
  return (
    pathname === "/admin" ||
    pathname === "/admin/board" ||
    pathname === "/admin/herd" ||
    pathname === "/admin/problems"
  );
}

export function OwnerChrome({
  children,
  farmName,
}: {
  children: ReactNode;
  farmName: string;
}) {
  const pathname = usePathname() ?? "/admin";
  const [open, setOpen] = useState(false);
  const showMobileTabs = isOwnerTab(pathname);

  return (
    <div className="owner-app flex min-h-dvh bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] md:flex">
        <div className="flex items-center gap-3 border-b border-[hsl(var(--border))] px-5 py-4">
          <GowshalaMark className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold tracking-tight text-primary">{farmName}</p>
            <p className="truncate text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Owner
            </p>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {SIDEBAR_LINKS.map((link) => {
            const active = link.match(pathname);
            const Icon = link.icon;
            return (
              <SidebarLink key={link.href} href={link.href} active={active} labelKey={link.labelKey} icon={Icon} />
            );
          })}
        </nav>
        <div className="border-t border-[hsl(var(--border))] p-3">
          <SidebarLink href="/admin/settings" active={pathname.startsWith("/admin/settings")} labelKey="owner.settings.title" icon={PersonNavIcon} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] flex-col bg-[hsl(var(--card))] shadow-xl animate-rise">
            <div className="flex items-center justify-between border-b border-[hsl(var(--border))] px-4 py-3">
              <span className="font-display text-lg font-semibold text-primary">{farmName}</span>
              <button
                type="button"
                className="grid size-10 place-items-center rounded-full bg-secondary text-primary"
                onClick={() => setOpen(false)}
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
              {SIDEBAR_LINKS.map((link) => {
                const active = link.match(pathname);
                return (
                  <SidebarLink
                    key={link.href}
                    href={link.href}
                    active={active}
                    labelKey={link.labelKey}
                    icon={link.icon}
                    onNavigate={() => setOpen(false)}
                  />
                );
              })}
              <SidebarLink
                href="/admin/settings"
                active={pathname.startsWith("/admin/settings")}
                labelKey="owner.settings.title"
                icon={PersonNavIcon}
                onNavigate={() => setOpen(false)}
              />
            </nav>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/92 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:px-6">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full bg-secondary text-primary md:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1 md:hidden">
            <p className="truncate font-display text-lg font-semibold text-primary">{farmName}</p>
          </div>
          <Link
            href="/admin/settings"
            aria-label="Settings"
            className="ml-auto grid size-10 place-items-center rounded-full bg-secondary text-primary md:hidden"
          >
            <IconPerson className="size-5" />
          </Link>
          <p className="hidden truncate font-display text-xl font-semibold text-primary md:block">
            {farmName}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">{children}</div>

        {showMobileTabs ? (
          <nav className="shrink-0 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 pb-[env(safe-area-inset-bottom)] md:hidden">
            <div className="flex items-stretch px-2">
              <NavLink href="/admin" labelKey="owner.nav.home" active={pathname === "/admin"} icon={IconHome} />
              <NavLink href="/admin/board" labelKey="owner.nav.tasks" active={pathname.startsWith("/admin/board")} icon={IconTasks} />
              <NavLink href="/admin/herd" labelKey="owner.nav.cows" active={pathname.startsWith("/admin/herd")} icon={IconCow} />
              <NavLink href="/admin/problems" labelKey="owner.nav.problems" active={pathname.startsWith("/admin/problems")} icon={IconAlert} />
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
}

function SidebarLink({
  href,
  active,
  labelKey,
  icon: Icon,
  onNavigate,
}: {
  href: string;
  active: boolean;
  labelKey: string;
  icon: NavIcon;
  onNavigate?: () => void;
}) {
  const t = useT();
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span className="truncate">{t(labelKey)}</span>
    </Link>
  );
}

function NavLink({
  href,
  labelKey,
  active,
  icon: Icon,
}: {
  href: string;
  labelKey: string;
  active: boolean;
  icon: ComponentType<IconProps>;
}) {
  const t = useT();
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium transition",
        active ? "text-primary" : "text-muted-foreground",
      )}
    >
      <Icon className="size-6" filled={active} strokeWidth={active ? 2.1 : 1.85} />
      {t(labelKey)}
    </Link>
  );
}

export function OwnerBackBar({ title, href = "/admin" }: { title: string; href?: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/92 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      <div className="flex w-full items-center gap-2 px-4 py-3">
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

export function OwnerMain({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 pb-8 pt-4 md:px-8 md:pt-6">
      {children}
    </main>
  );
}
