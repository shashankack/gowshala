export function GowshalaMark({
  className = "size-10",
}: {
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/cow.png"
      alt="Gowshala"
      className={`rounded-[13px] object-cover ${className}`}
    />
  );
}

function shade(hex: string, amount: number) {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((char) => char + char)
          .join("")
      : raw;
  const n = Number.parseInt(full, 16);
  const clamp = (value: number) => Math.max(0, Math.min(255, value));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const COATS = [
  "#b9825a",
  "#9c6b43",
  "#c8a777",
  "#d9cdb5",
  "#a9794f",
  "#6e5744",
  "#caa06f",
  "#e2dac8",
];

export function CowAvatar({
  coat,
  className = "size-16",
}: {
  coat: string;
  className?: string;
}) {
  const dark = shade(coat, -42);
  const muzzle = "#e9d4cf";
  const muzzleDark = "#caa9a4";
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="Cow"
    >
      <circle cx="50" cy="50" r="50" fill="#f1ebdd" />
      <path
        d="M31 33c-7-4-12-2-14-7 6-1 12 1 16 6Z"
        fill="#e7dcc4"
        stroke={muzzleDark}
        strokeWidth="1"
      />
      <path
        d="M69 33c7-4 12-2 14-7-6-1-12 1-16 6Z"
        fill="#e7dcc4"
        stroke={muzzleDark}
        strokeWidth="1"
      />
      <ellipse
        cx="24"
        cy="46"
        rx="11"
        ry="7"
        fill={dark}
        transform="rotate(-24 24 46)"
      />
      <ellipse
        cx="76"
        cy="46"
        rx="11"
        ry="7"
        fill={dark}
        transform="rotate(24 76 46)"
      />
      <path
        d="M50 24c16 0 27 10 27 24 0 8-4 14-9 18-4 10-10 14-18 14s-14-4-18-14c-5-4-9-10-9-18 0-14 11-24 27-24Z"
        fill={coat}
      />
      <path
        d="M50 28c4 0 7 3 7 8s-3 14-7 14-7-9-7-14 3-8 7-8Z"
        fill={shade(coat, 36)}
        opacity="0.65"
      />
      <ellipse cx="50" cy="70" rx="18" ry="13" fill={muzzle} />
      <ellipse cx="43" cy="71" rx="2.6" ry="3.4" fill={muzzleDark} />
      <ellipse cx="57" cy="71" rx="2.6" ry="3.4" fill={muzzleDark} />
      <circle cx="39" cy="52" r="4.4" fill="#2a2320" />
      <circle cx="61" cy="52" r="4.4" fill="#2a2320" />
      <circle cx="40.4" cy="50.6" r="1.4" fill="#fff" />
      <circle cx="62.4" cy="50.6" r="1.4" fill="#fff" />
    </svg>
  );
}

export function CowFace({
  name,
  className = "size-16",
}: {
  name: string;
  className?: string;
}) {
  const coat = COATS[Math.abs(hash(name)) % COATS.length]!;
  return <CowAvatar coat={coat} className={className} />;
}

function hash(value: string) {
  let total = 0;
  for (let index = 0; index < value.length; index += 1)
    total = (total + value.charCodeAt(index) * (index + 1)) % 997;
  return total;
}
