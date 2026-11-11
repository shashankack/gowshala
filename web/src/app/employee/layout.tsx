import type { ReactNode } from "react";

import { WorkerChrome } from "@/components/worker/shell";

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return <WorkerChrome>{children}</WorkerChrome>;
}
