import Image from "next/image";
import { WifiOff } from "lucide-react";

/**
 * Página de fallback do service worker (`public/sw.js`) quando uma navegação falha sem rede e
 * nada equivalente está em cache. Precisa ser 100% estática — nenhum fetch de dados — para que o
 * service worker consiga pré-cacheá-la na instalação e servi-la de verdade offline.
 */
export default function OfflinePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background px-6 py-16 text-center">
      <Image
        src="/logo.jpg"
        alt="Barbearia Rodrigues"
        width={72}
        height={72}
        className="rounded-full border border-gold/30"
      />
      <WifiOff className="size-8 text-muted-foreground" />
      <h1 className="text-xl font-semibold tracking-tight">Sem conexão</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Não foi possível carregar esta página sem internet. Verifique sua conexão e tente
        novamente.
      </p>
    </div>
  );
}
