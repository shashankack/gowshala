import type { ReactNode } from "react";

/** Required by the App Router. This worker serves JSON only. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
