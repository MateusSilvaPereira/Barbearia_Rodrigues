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
};

export default nextConfig;
