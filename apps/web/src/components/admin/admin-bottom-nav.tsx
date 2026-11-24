"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useRouteProgressStore } from "@/stores/route-progress-store";
import { MOBILE_PRIMARY_ITEMS, NAV_GROUPS } from "./nav-config";

export function AdminBottomNav() {
  const pathname = usePathname();
  const startProgress = useRouteProgressStore((s) => s.start);
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-border bg-background/95 backdrop-blur md:hidden">
      {MOBILE_PRIMARY_ITEMS.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => !active && startProgress()}
            className={cn(
              "flex flex-1 cursor-pointer flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors active:scale-95",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-5" />
            {item.label}
          </Link>
        );
      })}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground">
            <Menu className="size-5" />
            Mais
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[80svh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Módulos</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 pb-6">
            {NAV_GROUPS.map((navGroup) => (
              <div key={navGroup.label} className="flex flex-col gap-2">
                <span className="text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                  {navGroup.label}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {navGroup.items.map((item) => {
                    const Icon = item.icon;
                    if (!item.implemented) {
                      return (
                        <div
                          key={item.label}
                          className="flex cursor-not-allowed flex-col items-center gap-1.5 rounded-lg border border-border/60 p-3 text-center text-xs text-muted-foreground/50"
                        >
                          <Icon className="size-5" />
                          {item.label}
                          <Badge variant="outline" className="h-4 px-1 text-[9px]">
                            Em breve
                          </Badge>
                        </div>
                      );
                    }
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => {
                          setOpen(false);
                          if (pathname !== item.href) startProgress();
                        }}
                        className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-border p-3 text-center text-xs font-medium transition-all hover:border-gold/40 hover:bg-muted hover:shadow-sm active:scale-95"
                      >
                        <Icon className="size-5 text-muted-foreground transition-colors group-hover:text-gold" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
