"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";
import { useLoadingStore } from "@/stores/loading-store";
import { logout as logoutRequest } from "@/lib/api/auth";

export default function ContaLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clear = useAuthStore((s) => s.clear);
  const showLoading = useLoadingStore((s) => s.show);
  const hideLoading = useLoadingStore((s) => s.hide);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (useAuthStore.persist?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    return useAuthStore.persist?.onFinishHydration?.(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated && (!accessToken || !user?.customerId)) {
      router.replace("/conta/login");
    }
  }, [hydrated, accessToken, user, router]);

  async function handleLogout() {
    showLoading("Saindo...");
    try {
      if (refreshToken) await logoutRequest(refreshToken).catch(() => undefined);
      clear();
      router.push("/conta/login");
    } finally {
      hideLoading();
    }
  }

  if (!hydrated || !accessToken || !user?.customerId) {
    return <div className="flex min-h-svh items-center justify-center bg-background" />;
  }

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-20 items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <Image src="/logo.jpg" alt="Barbearia Rodrigues" width={56} height={56} className="rounded-full border border-gold/30" />
          <span className="font-heading text-base font-semibold">Minha conta</span>
        </div>
        <Button size="sm" variant="ghost" onClick={handleLogout}>
          <LogOut className="size-4" />
          Sair
        </Button>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
