"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";
import { AdminBottomNav } from "@/components/admin/admin-bottom-nav";
import { useAuthStore } from "@/stores/auth-store";
import { isStaff } from "@/lib/roles";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (useAuthStore.persist?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    return useAuthStore.persist?.onFinishHydration?.(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) {
      router.replace("/admin/login");
    } else if (user && !isStaff(user.roles)) {
      router.replace("/conta");
    }
  }, [hydrated, accessToken, user, router]);

  if (!hydrated || !accessToken || (user && !isStaff(user.roles))) {
    return <div className="flex min-h-svh items-center justify-center bg-background" />;
  }

  return (
    <div className="flex min-h-svh bg-background">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar />
        <main className="flex-1 overflow-y-auto p-4 pb-20 md:p-6 md:pb-6">{children}</main>
      </div>
      <AdminBottomNav />
    </div>
  );
}
