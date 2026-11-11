import Link from "next/link";

import { IconLogout, type IconProps } from "@/components/icons";

export function SettingsHero({
  eyebrow,
  name,
  detail,
}: {
  eyebrow: string;
  name: string;
  detail?: string;
}) {
  const initial = name.trim().charAt(0).toUpperCase() || "G";
  return (
    <section className="flex items-center gap-4 rounded-[1.5rem] bg-[#fffdf7] p-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#214b3a] font-display text-2xl font-semibold text-[#fffdf7]">
        {initial}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-[#7c8775]">{eyebrow}</span>
        <span className="mt-0.5 block truncate font-display text-2xl text-[#214b3a]">{name}</span>
        {detail ? <span className="block truncate text-sm text-[#5c675c]">{detail}</span> : null}
      </span>
    </section>
  );
}

export function SettingsSection({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      {title ? (
        <h2 className="px-1 text-xs font-semibold text-[#7c8775]">{title}</h2>
      ) : null}
      {children}
    </section>
  );
}

export function SettingsGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

export function SettingsTile({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: (props: IconProps) => React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[7.25rem] flex-col items-start justify-between rounded-[1.5rem] bg-[#fffdf7] p-4 transition-colors hover:bg-[#f3eee3]"
    >
      <span className="grid size-11 place-items-center rounded-2xl bg-[#e6ecda] text-[#214b3a]">
        <Icon className="size-5" />
      </span>
      <span className="pr-1 font-semibold leading-snug text-[#214b3a]">{label}</span>
    </Link>
  );
}

export function SettingsLogout({
  action,
  label,
}: {
  action: (formData: FormData) => void | Promise<void>;
  label: string;
}) {
  return (
    <form action={action}>
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fde8e4] font-semibold text-[#8a2e1b]"
      >
        <IconLogout className="size-4" />
        {label}
      </button>
    </form>
  );
}

export function SettingsNote({ title, body }: { title: string; body: string }) {
  return (
    <section className="rounded-[1.5rem] bg-[#fffdf7] p-4 text-sm leading-relaxed text-[#5c675c]">
      <h2 className="font-semibold text-[#214b3a]">{title}</h2>
      <p className="mt-2">{body}</p>
    </section>
  );
}
