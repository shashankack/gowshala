import type { SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

function Svg({ className, size, strokeWidth = 1.75, children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      className={className}
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconHome(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 11.2 12 4.8l7.5 6.4" />
      <path d="M7 10.8V19h10v-8.2" />
      <path d="M10 19v-5h4v5" />
    </Svg>
  );
}

export function IconTasks(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="6.5" y="3.5" width="11" height="17" rx="2.2" />
      <path d="M9 3.5h6v2.4H9z" />
      <path d="M9.2 11.2 11 13l3.4-3.4" />
      <path d="M9.2 16.4 11 18.2l3.4-3.4" />
    </Svg>
  );
}

export function IconScan(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 4.5H5.8A1.3 1.3 0 0 0 4.5 5.8V8" />
      <path d="M16 4.5h2.2A1.3 1.3 0 0 1 19.5 5.8V8" />
      <path d="M8 19.5H5.8A1.3 1.3 0 0 1 4.5 18.2V16" />
      <path d="M16 19.5h2.2a1.3 1.3 0 0 0 1.3-1.3V16" />
      <rect x="8.6" y="8.6" width="6.8" height="6.8" rx="1.4" />
    </Svg>
  );
}

export function IconCow(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.2 8.8C6.2 6.6 4.8 7 4.2 5.6c1.9.15 3.3 1.2 4.3 2.9" />
      <path d="M15.8 8.8c2-2.2 3.4-1.8 4-3.2-1.9.15-3.3 1.2-4.3 2.9" />
      <path d="M7.6 11.4c.7-2.7 2.2-4.3 4.4-4.3s3.7 1.6 4.4 4.3c.4 1.5.5 2.7.3 3.9-.4 2.3-2.1 3.8-4.7 3.8s-4.3-1.5-4.7-3.8c-.2-1.2-.1-2.4.3-3.9Z" />
      <ellipse cx="12" cy="15.5" rx="2.7" ry="1.7" />
      <circle cx="10.15" cy="11.55" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="13.85" cy="11.55" r="0.7" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 8.2v5" />
      <circle cx="12" cy="16.2" r="0.7" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconPerson(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.1" />
      <path d="M5.8 19.2c.7-3.4 3-5.2 6.2-5.2s5.5 1.8 6.2 5.2" />
    </Svg>
  );
}

export function IconPeople(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8.2" r="2.6" />
      <path d="M4.4 18.8c.6-2.9 2.5-4.4 4.6-4.4 2.2 0 4 1.5 4.6 4.4" />
      <circle cx="16.2" cy="8.8" r="2.2" />
      <path d="M15.2 14.6c1.9.2 3.4 1.5 4 4.2" />
    </Svg>
  );
}

export function IconMilk(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.4 8.6h7.2l.7 10.4a1.1 1.1 0 0 1-1.1 1.2H8.8a1.1 1.1 0 0 1-1.1-1.2z" />
      <path d="M9.5 8.6V7A2.5 2.5 0 0 1 12 4.6 2.5 2.5 0 0 1 14.5 7v1.6" />
      <path d="M8.2 12.6h7.6" />
    </Svg>
  );
}

export function IconRupee(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M8.6 8.2h6.8" />
      <path d="M8.6 11.2h6.8" />
      <path d="M10.4 8.2c2.6 0 4.2 1.3 4.2 3.2 0 2-1.6 3.3-4.2 3.3H9.6" />
      <path d="M9.4 14.6 14.8 18" />
    </Svg>
  );
}

export function IconShed(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.8 11.2 12 4.6l8.2 6.6" />
      <path d="M6 10.6V19h12v-8.4" />
      <path d="M10 19v-5.2h4V19" />
      <path d="M12 4.8v2.6" />
    </Svg>
  );
}

export function IconChart(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 19.2h15" />
      <path d="M7.2 16.2v-4.4" />
      <path d="M12 16.2V7.5" />
      <path d="M16.8 16.2v-7" />
    </Svg>
  );
}

export function IconAudit(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 4.6h6.2L19 9.4V19a1.4 1.4 0 0 1-1.4 1.4H8A1.4 1.4 0 0 1 6.6 19V6a1.4 1.4 0 0 1 1.4-1.4Z" />
      <path d="M14 4.8v4.4h4.4" />
      <path d="M9.2 13.2h5.8" />
      <path d="M9.2 16.4h3.8" />
    </Svg>
  );
}

export function IconQr(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4.5" y="4.5" width="6.2" height="6.2" rx="1.1" />
      <rect x="13.3" y="4.5" width="6.2" height="6.2" rx="1.1" />
      <rect x="4.5" y="13.3" width="6.2" height="6.2" rx="1.1" />
      <path d="M13.3 13.3h2.4v2.4" />
      <path d="M18.2 13.3v3.1h-2.5" />
      <path d="M13.3 19.5h2.6" />
    </Svg>
  );
}

export function IconHistory(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5.4 12a6.6 6.6 0 1 0 1.5-4.3" />
      <path d="M5.2 5.8v3.4h3.4" />
      <path d="M12 8.6V12l2.4 1.6" />
    </Svg>
  );
}

export function IconCamera(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.2 7.2 9.4 5.4h5.2l1.2 1.8H18a1.6 1.6 0 0 1 1.6 1.6v8.2A1.6 1.6 0 0 1 18 18.6H6a1.6 1.6 0 0 1-1.6-1.6V8.8A1.6 1.6 0 0 1 6 7.2z" />
      <circle cx="12" cy="12.4" r="3.1" />
    </Svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M8.2 12.2 10.8 14.8 15.8 9.6" />
    </Svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.8V12l3 2" />
    </Svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4.6" y="5.6" width="14.8" height="14" rx="2.2" />
      <path d="M8 4.6v2.6" />
      <path d="M16 4.6v2.6" />
      <path d="M4.6 10h14.8" />
      <path d="M9 14h.01" />
      <path d="M12 14h.01" />
      <path d="M15 14h.01" />
    </Svg>
  );
}

export function IconLeaf(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.4 16.8c5.2-1 9.4-5 10.8-10.6-5.6 1.4-9.6 5.6-10.8 10.6Z" />
      <path d="M9.2 14.2c1.6-1.8 3.8-3 6.4-3.6" />
      <path d="M7.2 18.4 12.6 12" />
    </Svg>
  );
}

export function IconPin(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 20.4s6.4-5.4 6.4-10A6.4 6.4 0 0 0 5.6 10.4c0 4.6 6.4 10 6.4 10Z" />
      <circle cx="12" cy="10.2" r="2.1" />
    </Svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10.6" cy="10.6" r="5.4" />
      <path d="m14.6 14.6 4.2 4.2" />
    </Svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 6.4v11.2" />
      <path d="M6.4 12h11.2" />
    </Svg>
  );
}

export function IconSpeak(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.6 9.4v5.2h3.2L12.2 18V6L7.8 9.4z" />
      <path d="M15.4 9.2a3.4 3.4 0 0 1 0 5.6" />
      <path d="M17.6 7.2a6.2 6.2 0 0 1 0 9.6" />
    </Svg>
  );
}

export function IconLogout(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 5.5H7.4A1.9 1.9 0 0 0 5.5 7.4v9.2a1.9 1.9 0 0 0 1.9 1.9H10" />
      <path d="M10.5 12H19" />
      <path d="M15.8 8.6 19.2 12l-3.4 3.4" />
    </Svg>
  );
}

export function IconLanguage(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M4.8 12h14.4" />
      <path d="M12 3.8c2.4 2.6 3.6 5.4 3.6 8.2s-1.2 5.6-3.6 8.2" />
      <path d="M12 3.8C9.6 6.4 8.4 9.2 8.4 12s1.2 5.6 3.6 8.2" />
    </Svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </Svg>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5.5 9 6.5 6.5L18.5 9" />
    </Svg>
  );
}

export function IconBack(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.8 5.5 8.2 12l6.6 6.5" />
    </Svg>
  );
}

export function IconPlay(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 7.4v9.2L17.2 12z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconPackage(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.8 20 8v8l-8 4.2L4 16V8z" />
      <path d="M12 12 20 8" />
      <path d="M12 12v8.2" />
      <path d="M12 12 4 8" />
    </Svg>
  );
}

export function IconTrend(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.6 15.6 9.4 10.8l3.2 3.2 6.8-7.2" />
      <path d="M14.6 6.8h4.8v4.8" />
    </Svg>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.8v9.4" />
      <path d="M8.2 10.8 12 14.6l3.8-3.8" />
      <path d="M5.2 18.4h13.6" />
    </Svg>
  );
}

export function IconPrint(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7.2 9V5.6h9.6V9" />
      <path d="M7.2 14.8H5.6A1.6 1.6 0 0 1 4 13.2V10a1.6 1.6 0 0 1 1.6-1.6h12.8A1.6 1.6 0 0 1 20 10v3.2a1.6 1.6 0 0 1-1.6 1.6H16.8" />
      <rect x="7.2" y="13.2" width="9.6" height="5.6" rx="0.8" />
    </Svg>
  );
}
