import type { ReactNode } from "react";

import { AdminNav } from "@/components/layout/admin-nav";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-shell md:pl-64 [&_main.app-scene]:pb-28 [&_main.app-scene]:md:pb-10">
      <AdminNav />
      {children}
    </div>
  );
}
