import Link from "next/link";

import { IconLogout, type IconProps } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
    <Card className="flex-row items-center gap-4 rounded-[1.5rem] p-4 shadow-none">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary font-display text-2xl font-semibold text-primary-foreground">
        {initial}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-muted-foreground">{eyebrow}</span>
        <span className="mt-0.5 block truncate font-display text-2xl text-primary">{name}</span>
        {detail ? <span className="block truncate text-sm text-muted-foreground">{detail}</span> : null}
      </span>
    </Card>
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
        <h2 className="px-1 text-xs font-semibold text-muted-foreground">{title}</h2>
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
    <Link href={href} className="block">
      <Card className="min-h-[7.25rem] items-start justify-between gap-0 rounded-[1.5rem] p-4 shadow-none transition-colors hover:bg-secondary">
        <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
          <Icon className="size-5" />
        </span>
        <span className="pr-1 font-semibold leading-snug text-primary">{label}</span>
      </Card>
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
      <Button
        type="submit"
        variant="destructive"
        size="lg"
        className="h-12 w-full bg-destructive/10 text-destructive hover:bg-destructive/20 md:h-12"
      >
        <IconLogout className="size-4" />
        {label}
      </Button>
    </form>
  );
}

export function SettingsNote({ title, body }: { title: string; body: string }) {
  return (
    <Card className="gap-0 rounded-[1.5rem] p-4 text-sm leading-relaxed text-muted-foreground shadow-none">
      <h2 className="font-semibold text-primary">{title}</h2>
      <p className="mt-2">{body}</p>
    </Card>
  );
}
