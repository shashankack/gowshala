"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, LogOut, MapPin, Milk, Users } from "lucide-react";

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
  },
  {
    href: "/admin/tasks",
    labelKey: "nav.tasks",
    icon: ClipboardList,
    match: (path: string) => path.startsWith("/admin/tasks"),
  },
  {
    href: "/admin/locations",
    labelKey: "nav.locations",
    icon: MapPin,
    match: (path: string) => path.startsWith("/admin/locations"),
  },
  {
    href: "/admin/employees",
    labelKey: "nav.employees",
    icon: Users,
    match: (path: string) => path.startsWith("/admin/employees"),
  },
  {
    href: "/admin/cows",
    labelKey: "nav.cows",
    icon: Milk,
    match: (path: string) => path.startsWith("/admin/cows"),
  },
] as const;

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  layout,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
  layout: "desktop" | "mobile";
}) {
  if (layout === "desktop") {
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
            <NavLink
              key={link.href}
              href={link.href}
              label={t(link.labelKey)}
              icon={link.icon}
              active={link.match(pathname)}
              layout="desktop"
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

      {/* Mobile — bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <nav
          aria-label={t("nav.ariaLabelAdmin")}
          className="glass-panel-strong mx-auto flex max-w-lg items-stretch gap-0.5 rounded-2xl p-1.5 shadow-[0_-12px_40px_hsl(0_0%_0%/0.45)]"
        >
          {links.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              label={t(link.labelKey)}
              icon={link.icon}
              active={link.match(pathname)}
              layout="mobile"
            />
          ))}
          <ThemeToggle size="nav" />
          <form action={logoutAction} className="flex flex-1">
            <button
              type="submit"
              className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-muted-foreground transition-colors"
            >
              <span className="flex size-9 items-center justify-center rounded-xl">
                <LogOut className="size-[1.15rem]" />
              </span>
              <span className="truncate text-[10px] font-semibold tracking-wide">{t("common.logOut")}</span>
            </button>
          </form>
        </nav>
      </div>
    </>
  );
}
