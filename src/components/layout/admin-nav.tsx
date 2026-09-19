"use client";

import { useEffect, useId, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Droplets,
  Eye,
  FileClock,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Milk,
  Users,
  X,
} from "lucide-react";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { logoutAction } from "@/features/auth/actions";
import { LocaleSwitcher } from "@/i18n/locale-switcher";
import { useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

const links = [
  {
    href: "/admin",
    labelKey: "nav.dashboard",
    icon: LayoutDashboard,
    match: (path: string) => path === "/admin",
    essential: true,
  },
  {
    href: "/supervisor",
    labelKey: "nav.operations",
    icon: Eye,
    match: (path: string) => path.startsWith("/supervisor"),
    essential: true,
  },
  {
    href: "/admin/tasks",
    labelKey: "nav.tasks",
    icon: ClipboardList,
    match: (path: string) => path.startsWith("/admin/tasks"),
    essential: true,
  },
  {
    href: "/admin/milk",
    labelKey: "nav.milk",
    icon: Droplets,
    match: (path: string) => path.startsWith("/admin/milk"),
    essential: false,
  },
  {
    href: "/admin/finance",
    labelKey: "nav.finance",
    icon: IndianRupee,
    match: (path: string) => path.startsWith("/admin/finance"),
    essential: false,
  },
  {
    href: "/admin/reports",
    labelKey: "nav.reports",
    icon: BarChart3,
    match: (path: string) => path.startsWith("/admin/reports"),
    essential: false,
  },
  {
    href: "/admin/audit",
    labelKey: "nav.audit",
    icon: FileClock,
    match: (path: string) => path.startsWith("/admin/audit"),
    essential: false,
  },
  {
    href: "/admin/cows",
    labelKey: "nav.cows",
    icon: Milk,
    match: (path: string) => path.startsWith("/admin/cows"),
    essential: false,
  },
  {
    href: "/admin/employees",
    labelKey: "nav.employees",
    icon: Users,
    match: (path: string) => path.startsWith("/admin/employees"),
    essential: false,
  },
  {
    href: "/admin/locations",
    labelKey: "nav.locations",
    icon: MapPin,
    match: (path: string) => path.startsWith("/admin/locations"),
    essential: false,
  },
] as const;

function DesktopNavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold tracking-tight transition-all",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );
}

function MobileTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 transition-colors",
        active ? "text-primary" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl transition-colors",
          active ? "bg-primary/15 text-primary" : "bg-transparent",
        )}
      >
        <Icon className="size-[1.15rem]" />
      </span>
      <span className="truncate text-[10px] font-semibold tracking-wide">{label}</span>
    </Link>
  );
}

export function AdminNav() {
  const t = useT();
  const pathname = usePathname() ?? "/admin";
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerTitleId = useId();
  const essentials = links.filter((link) => link.essential);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      {/* Desktop — center floating */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-50 hidden justify-center px-4 md:flex">
        <nav
          aria-label={t("nav.ariaLabelAdmin")}
          className="pointer-events-auto glass-panel-strong flex items-center gap-1 rounded-full p-1.5 pl-2 shadow-[0_18px_50px_hsl(0_0%_0%/0.55)]"
        >
          <Link
            href="/admin"
            className="mr-1 rounded-full px-3 py-1.5 font-display text-sm font-semibold tracking-tight text-primary"
          >
            {t("common.brand")}
          </Link>
          <div className="mx-1 h-6 w-px bg-border/80" />
          {links.map((link) => (
            <DesktopNavLink
              key={link.href}
              href={link.href}
              label={t(link.labelKey)}
              icon={link.icon}
              active={link.match(pathname)}
            />
          ))}
          <div className="mx-1 h-6 w-px bg-border/80" />
          <LocaleSwitcher size="sm" />
          <ThemeToggle />
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-foreground"
            >
              <LogOut className="size-4" />
              {t("common.logOut")}
            </button>
          </form>
        </nav>
      </div>

      {/* Mobile — essentials only */}
      <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <nav
          aria-label={t("nav.ariaLabelAdmin")}
          className="glass-panel-strong mx-auto flex max-w-lg items-stretch gap-0.5 rounded-2xl p-1.5 shadow-[0_-12px_40px_hsl(0_0%_0%/0.45)]"
        >
          {essentials.map((link) => (
            <MobileTab
              key={link.href}
              href={link.href}
              label={t(link.labelKey)}
              icon={link.icon}
              active={link.match(pathname)}
            />
          ))}
          <button
            type="button"
            aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-drawer"
            onClick={() => setMenuOpen((open) => !open)}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 transition-colors",
              menuOpen ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-xl transition-colors",
                menuOpen ? "bg-primary/15 text-primary" : "bg-transparent",
              )}
            >
              {menuOpen ? <X className="size-[1.15rem]" /> : <Menu className="size-[1.15rem]" />}
            </span>
            <span className="truncate text-[10px] font-semibold tracking-wide">
              {t("nav.menu")}
            </span>
          </button>
        </nav>
      </div>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[60] md:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <button
          type="button"
          aria-label={t("nav.closeMenu")}
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setMenuOpen(false)}
        />
        <aside
          id="admin-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby={drawerTitleId}
          className={cn(
            "absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col border-l border-border bg-card shadow-2xl transition-transform duration-300 ease-out",
            menuOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-4">
            <div>
              <p id={drawerTitleId} className="font-display text-lg font-semibold text-primary">
                {t("common.brand")}
              </p>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {t("nav.more")}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("nav.closeMenu")}
              onClick={() => setMenuOpen(false)}
              className="inline-flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label={t("nav.ariaLabelAdmin")}>
            <ul className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                const active = link.match(pathname);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors",
                        active
                          ? "bg-primary/15 text-primary"
                          : "text-foreground hover:bg-secondary",
                      )}
                    >
                      <Icon className="size-5 shrink-0" />
                      {t(link.labelKey)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="space-y-3 border-t border-border/70 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap items-center gap-2">
              <LocaleSwitcher size="sm" />
              <ThemeToggle size="sm" className="border border-border/80 bg-card" />
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border/80 bg-secondary/50 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                <LogOut className="size-4" />
                {t("common.logOut")}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
