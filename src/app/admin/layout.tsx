import type { ReactNode } from "react";

import { AdminNav } from "@/components/layout/admin-nav";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-shell [&_main.app-scene]:pb-28 [&_main.app-scene]:md:pb-10 [&_main.app-scene]:md:pt-24">
      <AdminNav />
      {children}
    </div>
  );
}
