import type { Metadata } from "next";
import type { ReactNode } from "react";

import { WorkerChrome } from "@/components/worker/shell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return <WorkerChrome>{children}</WorkerChrome>;
}
