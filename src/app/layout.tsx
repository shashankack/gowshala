import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { DM_Sans, Syne } from "next/font/google";

import { ThemeProvider, themeBootScript } from "@/components/theme/theme-provider";

import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gowshala",
  description: "Farm operations platform",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const fontVars = {
    "--font-display": "var(--font-syne), ui-sans-serif, system-ui, sans-serif",
    "--font-body": "var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif",
  } as CSSProperties;

  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-dvh antialiased" style={fontVars}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
