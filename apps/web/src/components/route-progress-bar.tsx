"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useRouteProgressStore } from "@/stores/route-progress-store";

export function RouteProgressBar() {
  const active = useRouteProgressStore((s) => s.active);
  const done = useRouteProgressStore((s) => s.done);
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [complete, setComplete] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    done();
  }, [pathname, done]);

  useEffect(() => {
    if (active) {
      setComplete(false);
      setVisible(true);
      return;
    }
    if (!visible) return;
    setComplete(true);
    const timeout = setTimeout(() => {
      setVisible(false);
      setComplete(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [active, visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[1000] h-0.5 bg-transparent">
      <div
        className="h-full bg-gold shadow-[0_0_8px_var(--gold)] transition-all ease-out"
        style={
          complete
            ? { width: "100%", opacity: 0, transitionDuration: "300ms" }
            : { width: "80%", opacity: 1, transitionDuration: "900ms" }
        }
      />
    </div>
  );
}
