"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function DoneSplash({ message }: { message: string }) {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => router.replace("/employee/today"), 1400);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-primary px-8 text-center text-primary-foreground">
      <div>
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-primary-foreground text-primary">
          <Check className="size-10" strokeWidth={2.4} />
        </span>
        <p className="mt-4 font-display text-3xl font-semibold">{message}</p>
      </div>
    </div>
  );
}
