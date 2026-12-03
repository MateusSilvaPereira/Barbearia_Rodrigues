import type { MetadataRoute } from "next";
import { getBusinessSettings } from "@/lib/api/business-settings";

/**
 * Dinâmico de propósito (busca `BusinessSettings` a cada acesso): nome e descrição do app
 * instalável seguem o princípio do projeto de que a identidade do negócio é 100% editável em
 * Configurações, nunca hardcoded — "Barbearia Rodrigues" é só o ponto de partida.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getBusinessSettings().catch(() => null);
  const name = settings?.name ?? "Barbearia Rodrigues";

  return {
    name,
    short_name: name,
    description:
      settings?.description ??
      "Agende seu horário, conheça nossos barbeiros e serviços.",
    start_url: "/",
    display: "standalone",
    background_color: "#17181B",
    theme_color: "#17181B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
