"use client";

import { AlertTriangle } from "lucide-react";

import { StatusScreen } from "@/components/layout/status-screen";
import { Button } from "@/components/ui/button";
import { themeBootScript } from "@/components/theme/theme-provider";

import "./globals.css";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <StatusScreen
          eyebrow="Gowshala"
          title="Something went wrong"
          description="The page hit a snag. Try again, or go back to the home screen."
          icon={<AlertTriangle className="size-6" />}
          actions={
            <>
              <Button type="button" onClick={reset}>
                Try again
              </Button>
              <Button asChild variant="outline">
                <a href="/">Home</a>
              </Button>
            </>
          }
        />
      </body>
    </html>
  );
}
