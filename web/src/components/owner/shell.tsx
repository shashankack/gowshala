"use client";

import Link, { useLinkStatus } from "next/link";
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
  ListChecks,
  MapPin,
  Menu,
  Milk,
  PawPrint,
  Users,
} from "lucide-react";

import { IconBack, IconPerson } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GowshalaMark } from "@/components/worker/mark";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

type NavIcon = ComponentType<{ className?: string; strokeWidth?: number }>;

function PersonNavIcon({ className }: { className?: string; strokeWidth?: number }) {
  return <IconPerson className={className} />;
}

const SIDEBAR_GROUPS: {
  href: string;
  labelKey: string;
  icon: NavIcon;
  match: (p: string) => boolean;
}[][] = [
  [
    { href: "/admin", labelKey: "owner.nav.home", icon: LayoutDashboard, match: (p) => p === "/admin" },
    { href: "/admin/board", labelKey: "owner.nav.tasks", icon: ClipboardList, match: (p) => p.startsWith("/admin/board") },
    { href: "/admin/herd", labelKey: "owner.nav.cows", icon: PawPrint, match: (p) => p.startsWith("/admin/herd") || p.startsWith("/admin/cows") },
    { href: "/admin/problems", labelKey: "owner.nav.problems", icon: AlertTriangle, match: (p) => p.startsWith("/admin/problems") },
  ],
  [
    { href: "/admin/milk", labelKey: "nav.milk", icon: Milk, match: (p) => p.startsWith("/admin/milk") },
    { href: "/admin/ledger", labelKey: "nav.ledger", icon: Droplets, match: (p) => p.startsWith("/admin/ledger") },
    { href: "/admin/finance", labelKey: "nav.finance", icon: IndianRupee, match: (p) => p.startsWith("/admin/finance") || p.startsWith("/admin/numbers") },
    { href: "/admin/employees", labelKey: "nav.employees", icon: Users, match: (p) => p.startsWith("/admin/employees") },
  ],
  [
    { href: "/admin/tasks", labelKey: "nav.tasks", icon: ListChecks, match: (p) => p.startsWith("/admin/tasks") },
    { href: "/admin/locations", labelKey: "nav.locations", icon: MapPin, match: (p) => p.startsWith("/admin/locations") },
    { href: "/admin/reports", labelKey: "nav.reports", icon: BarChart3, match: (p) => p.startsWith("/admin/reports") },
    { href: "/admin/audit", labelKey: "nav.audit", icon: FileClock, match: (p) => p.startsWith("/admin/audit") },
  ],
];

const SIDEBAR_LINKS = SIDEBAR_GROUPS.flat();

const MOBILE_TABS: {
  href: string;
  labelKey: string;
  icon: NavIcon;
  match: (p: string) => boolean;
}[] = [
  { href: "/admin", labelKey: "owner.nav.home", icon: LayoutDashboard, match: (p) => p === "/admin" },
  { href: "/admin/board", labelKey: "owner.nav.tasks", icon: ClipboardList, match: (p) => p.startsWith("/admin/board") },
  { href: "/admin/herd", labelKey: "owner.nav.cows", icon: PawPrint, match: (p) => p.startsWith("/admin/herd") || p.startsWith("/admin/cows") },
  { href: "/admin/problems", labelKey: "owner.nav.problems", icon: AlertTriangle, match: (p) => p.startsWith("/admin/problems") },
];

export function OwnerChrome({
  children,
  farmName,
}: {
  children: ReactNode;
  farmName: string;
}) {
  const pathname = usePathname() ?? "/admin";
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <div className="owner-app fixed inset-0 flex overflow-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))] print:static print:inset-auto print:h-auto print:overflow-visible">
      {/* Desktop sidebar — stays on screen; the page column scrolls on its own. */}
      <aside className="hidden h-full w-60 shrink-0 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] md:flex">
        <div className="flex items-center gap-3 px-4 py-5">
          <GowshalaMark className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold leading-tight tracking-tight text-primary">{farmName}</p>
            <p className="truncate text-xs text-muted-foreground">{t("owner.tagline")}</p>
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-3">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group[0]?.href} className="space-y-0.5">
              {group.map((link) => (
                <SidebarLink
                  key={link.href}
                  href={link.href}
                  active={link.match(pathname)}
                  labelKey={link.labelKey}
                  icon={link.icon}
                />
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-[hsl(var(--border))] p-3">
          <SidebarLink href="/admin/settings" active={pathname.startsWith("/admin/settings")} labelKey="owner.settings.title" icon={PersonNavIcon} />
        </div>
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[min(18rem,85vw)] p-0 md:hidden">
          <SheetHeader className="border-b border-border px-4 py-3 text-left">
            <SheetTitle className="font-display text-lg text-primary">{farmName}</SheetTitle>
          </SheetHeader>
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
        </SheetContent>
      </Sheet>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/92 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="rounded-full md:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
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
        </header>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">{children}</div>

        <nav className="shrink-0 px-3 pb-[max(0.7rem,env(safe-area-inset-bottom))] pt-2 md:hidden">
          <div className="grid grid-cols-4 gap-1 rounded-[1.75rem] bg-card/95 p-1.5 shadow-[0_18px_40px_-20px_hsl(153_28%_12%/0.5)] ring-1 ring-foreground/10 backdrop-blur-xl">
            {MOBILE_TABS.map((tab) => (
              <NavLink
                key={tab.href}
                href={tab.href}
                labelKey={tab.labelKey}
                active={tab.match(pathname)}
                icon={tab.icon}
              />
            ))}
          </div>
        </nav>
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
      <LinkPendingMark />
    </Link>
  );
}

function LinkPendingMark() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <span className="ml-auto size-1.5 shrink-0 animate-pulse rounded-full bg-current" aria-hidden />;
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
  icon: NavIcon;
}) {
  const t = useT();
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[1.25rem] px-1 py-2 text-[0.68rem] font-semibold leading-none",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
      )}
    >
      <TabIcon active={active} icon={Icon} />
      <span className="max-w-full truncate">{t(labelKey)}</span>
    </Link>
  );
}

function TabIcon({ active, icon: Icon }: { active: boolean; icon: NavIcon }) {
  const { pending } = useLinkStatus();
  return (
    <Icon className={cn("size-5", pending && "opacity-50")} strokeWidth={active ? 2.25 : 1.75} />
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
