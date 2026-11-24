"use client";

import { Scissors } from "lucide-react";
import { useLoadingStore } from "@/stores/loading-store";

export function LoadingOverlay() {
  const message = useLoadingStore((s) => s.message);

  if (!message) return null;

  return (
    <div className="fixed inset-0 z-[999] flex flex-col items-center justify-center gap-4 bg-background/85 backdrop-blur-sm">
      <Scissors className="size-10 animate-[spin_1.1s_ease-in-out_infinite] text-gold" />
      <p className="font-heading text-sm font-medium text-foreground">{message}</p>
    </div>
  );
}
