"use client";

import { useEffect } from "react";

/**
 * Registra `public/sw.js` só em produção — em desenvolvimento o Turbopack já reconstrói e serve
 * os arquivos de forma diferente a cada hot reload, e um service worker ficaria cacheando
 * respostas antigas por cima disso, dando falsos negativos difíceis de depurar.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Falha ao registrar o service worker", error);
    });
  }, []);

  return null;
}
