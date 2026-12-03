import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * Cache Components (PPR) fica desligado de propósito: este é um sistema
   * transacional (agenda, caixa, estoque) onde quase todo dado é dinâmico
   * e por usuário. O modelo clássico (fetch sem cache por padrão) evita
   * exigir "use cache"/<Suspense> em cada leitura e reduz risco de servir
   * dado desatualizado em telas administrativas.
   */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // Nunca cacheado pelo navegador: o service worker precisa ser revalidado a cada visita
        // para que uma atualização dele (e, por tabela, do app) chegue aos clientes já instalados.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
