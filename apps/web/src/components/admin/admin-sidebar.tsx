"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRouteProgressStore } from "@/stores/route-progress-store";
import { useSidebarStore } from "@/stores/sidebar-store";
import { NAV_GROUPS } from "./nav-config";

const STORAGE_KEY = "barbearia-sidebar-collapsed-groups";

export function AdminSidebar() {
  const pathname = usePathname();
  const startProgress = useRouteProgressStore((s) => s.start);
  const sidebarCollapsed = useSidebarStore((s) => s.collapsed);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setCollapsed(JSON.parse(stored));
    } catch {
      // ignora storage indisponível
    }
  }, []);

  function toggleGroup(label: string) {
    setCollapsed((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora storage indisponível
      }
      return next;
    });
  }

  const activeGroupLabel = NAV_GROUPS.find((g) => g.items.some((item) => item.href === pathname))?.label;

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col bg-sidebar transition-[width] duration-200 md:flex",
        sidebarCollapsed ? "w-16" : "w-60",
      )}
    >
      <div className="flex h-20 items-center gap-2.5 overflow-hidden px-4">
        <Image
          src="/logo.jpg"
          alt="Barbearia Rodrigues"
          width={52}
          height={52}
          className="shrink-0 rounded-full border border-gold/30"
        />
        {!sidebarCollapsed && (
          <span className="font-heading truncate text-base leading-tight font-semibold text-sidebar-foreground">
            Barbearia Rodrigues
          </span>
        )}
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-1">
          {NAV_GROUPS.map((navGroup) => {
            const isOpen = navGroup.label === activeGroupLabel || !collapsed[navGroup.label];
            return (
            <div key={navGroup.label} className="flex flex-col gap-0.5 pb-2">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(navGroup.label)}
                  className="group/section flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-[10px] font-semibold tracking-wider text-sidebar-foreground/35 uppercase transition-colors hover:text-sidebar-foreground/70"
                >
                  <ChevronRight
                    className={cn("size-3 shrink-0 transition-transform", isOpen && "rotate-90")}
                  />
                  {navGroup.label}
                </button>
              )}
              {(sidebarCollapsed || isOpen) && navGroup.items.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;

                if (!item.implemented) {
                  return (
                    <div
                      key={item.label}
                      className={cn(
                        "flex cursor-not-allowed items-center justify-between gap-2 rounded-md border border-transparent px-3 py-2 text-sm text-sidebar-foreground/40",
                        sidebarCollapsed && "justify-center px-0",
                      )}
                      title={sidebarCollapsed ? `${item.label} — chegando em uma próxima fase` : "Chegando em uma próxima fase"}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="size-4" />
                        {!sidebarCollapsed && item.label}
                      </span>
                      {!sidebarCollapsed && (
                        <Badge variant="outline" className="h-5 px-1.5 text-[10px] text-sidebar-foreground/40">
                          Em breve
                        </Badge>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => !active && startProgress()}
                    className={cn(
                      "group flex cursor-pointer items-center gap-2 rounded-md border border-transparent px-3 py-2 text-sm font-medium transition-all",
                      sidebarCollapsed && "justify-center px-0",
                      active
                        ? "border-gold/30 bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                        : "text-sidebar-foreground/80 hover:border-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        active ? "text-gold" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground",
                      )}
                    />
                    {!sidebarCollapsed && item.label}
                  </Link>
                );
              })}
            </div>
            );
          })}
        </nav>
      </ScrollArea>
    </aside>
  );
}
