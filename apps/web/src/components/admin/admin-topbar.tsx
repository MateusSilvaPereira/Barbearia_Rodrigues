"use client";

import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, User } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "@/lib/roles";
import { useAuthStore } from "@/stores/auth-store";
import { useLoadingStore } from "@/stores/loading-store";
import { useSidebarStore } from "@/stores/sidebar-store";
import { logout as logoutRequest } from "@/lib/api/auth";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AdminTopbar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clear = useAuthStore((s) => s.clear);
  const showLoading = useLoadingStore((s) => s.show);
  const hideLoading = useLoadingStore((s) => s.hide);
  const toggleSidebar = useSidebarStore((s) => s.toggle);

  async function handleLogout() {
    showLoading("Saindo...");
    try {
      if (refreshToken) {
        await logoutRequest(refreshToken).catch(() => undefined);
      }
      clear();
      router.push("/admin/login");
    } finally {
      hideLoading();
    }
  }

  return (
    <header className="flex h-20 items-center justify-between gap-3 bg-background px-4">
      <Button
        size="icon"
        variant="ghost"
        className="hidden md:inline-flex"
        onClick={toggleSidebar}
        title="Mostrar/ocultar menu"
      >
        <Menu className="size-4" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger className="group flex cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 outline-none transition-all hover:border-border hover:bg-muted">
          <Avatar className="size-9 ring-2 ring-gold/30 transition-all group-hover:ring-gold/60">
            <AvatarFallback className="bg-gold/15 text-sm font-semibold text-gold">
              {user ? initials(user.name) : <User className="size-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden text-left sm:block">
            <p className="font-heading text-sm leading-none font-semibold">{user?.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {user?.roles.map((r) => (
                <span
                  key={r}
                  className={cn(
                    "rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium",
                    ROLE_BADGE_CLASSES[r] ?? "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {ROLE_LABELS[r] ?? r}
                </span>
              ))}
            </div>
          </div>
          <ChevronDown className="hidden size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 sm:block" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar className="size-10 ring-2 ring-gold/30">
              <AvatarFallback className="bg-gold/15 text-sm font-semibold text-gold">
                {user ? initials(user.name) : <User className="size-4" />}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="font-heading truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 px-2 pb-2">
            {user?.roles.map((r) => (
              <span
                key={r}
                className={cn(
                  "rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-medium",
                  ROLE_BADGE_CLASSES[r] ?? "border-border bg-muted text-muted-foreground",
                )}
              >
                {ROLE_LABELS[r] ?? r}
              </span>
            ))}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={handleLogout}>
            <LogOut className="size-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
