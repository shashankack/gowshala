"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AlertTriangle, ClipboardList, Globe, Home, UserRound } from "lucide-react";

import { GowshalaMark } from "@/components/worker/mark";
import { setLocaleAction } from "@/i18n/actions";
import { locales, type Locale } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/locale-provider";
import { cn } from "@/lib/utils";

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
  const tab = isOwnerTab(pathname);

  return (
    <div className="owner-app flex min-h-dvh flex-col">
      {tab ? <OwnerHeader farmName={farmName} /> : null}
      {children}
      {tab ? <OwnerNav /> : null}
    </div>
  );
}

function OwnerHeader({ farmName }: { farmName: string }) {
  const t = useT();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[#e0dccc] bg-[#f6f0e4]/92 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-[480px] items-center gap-3 px-5 py-3">
        <Link href="/admin" className="flex min-w-0 items-center gap-3">
          <GowshalaMark className="size-[34px] shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-xl font-semibold tracking-tight text-[#214b3a]">
              {farmName}
            </span>
            <span className="block truncate text-[11px] uppercase tracking-[0.16em] text-[#78796a]">
              {t("owner.tagline")}
            </span>
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="relative">
            <button
              type="button"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#eee9df] px-3 text-sm font-medium text-[#214b3a]"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              <Globe className="size-4" />
              {t(`locale.${locale}`)}
            </button>
            {open ? (
              <ul className="absolute right-0 z-30 mt-2 w-36 overflow-hidden rounded-2xl border border-[#e0dccc] bg-[#fffdf7] py-1 shadow-lg">
                {locales.map((code) => (
                  <li key={code}>
                    <button
                      type="button"
                      className={cn(
                        "block w-full px-3 py-2 text-left text-sm",
                        code === locale ? "bg-[#e6ecda] font-semibold text-[#214b3a]" : "text-[#214b3a]",
                      )}
                      onClick={() => {
                        setOpen(false);
                        if (code !== locale) void setLocaleAction(code as Locale);
                      }}
                    >
                      {t(`locale.${code}`)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <Link
            href="/admin/settings"
            aria-label={t("owner.settings.title")}
            className="grid size-10 place-items-center rounded-full bg-[#eee9df] text-[#214b3a]"
          >
            <UserRound className="size-5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function OwnerNav() {
  const t = useT();
  const pathname = usePathname() ?? "/admin";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e0dccc] bg-[#fffdf7]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-[480px] items-stretch px-2">
        <NavLink href="/admin" label={t("owner.nav.home")} active={pathname === "/admin"}>
          <Home className="size-6" />
        </NavLink>
        <NavLink href="/admin/board" label={t("owner.nav.tasks")} active={pathname.startsWith("/admin/board")}>
          <ClipboardList className="size-6" />
        </NavLink>
        <NavLink href="/admin/herd" label={t("owner.nav.cows")} active={pathname.startsWith("/admin/herd")}>
          <CowNavIcon />
        </NavLink>
        <NavLink
          href="/admin/problems"
          label={t("owner.nav.problems")}
          active={pathname.startsWith("/admin/problems")}
        >
          <AlertTriangle className="size-6" />
        </NavLink>
      </div>
    </nav>
  );
}

function NavLink({
  href,
  label,
  active,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium transition",
        active ? "text-[#214b3a]" : "text-[#78796a]",
      )}
    >
      {children}
      {label}
    </Link>
  );
}

function CowNavIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 9c-1.5-1-2.5-.4-3-1.4 1.4-.4 2.6.2 3.4 1.4M18 9c1.5-1 2.5-.4 3-1.4-1.4-.4-2.6.2-3.4 1.4" strokeLinecap="round" />
      <ellipse cx="12" cy="13" rx="6.5" ry="5.5" />
      <path d="M9.5 13h.01M14.5 13h.01" strokeLinecap="round" />
    </svg>
  );
}

export function OwnerBackBar({ title, href = "/admin" }: { title: string; href?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e0dccc] bg-[#f6f0e4]/92 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-[480px] items-center gap-2 px-4 py-3">
        <Link
          href={href}
          className="grid size-10 place-items-center rounded-full bg-[#eee9df] text-lg text-[#214b3a]"
          aria-label={title}
        >
          ←
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold text-[#214b3a]">{title}</h1>
      </div>
    </header>
  );
}

export function OwnerMain({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-4 px-5 pb-28 pt-4">{children}</main>;
}
