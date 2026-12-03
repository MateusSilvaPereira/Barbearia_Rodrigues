"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const DISMISS_KEY = "br-install-prompt-dismissed";
const SHOW_DELAY_MS = 15_000;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Convite de instalação discreto do site público — nunca uma tela obrigatória antes do conteúdo:
 * só aparece depois de um tempo navegando, nunca no painel administrativo, nunca se o app já
 * estiver instalado (`display-mode: standalone`) ou se o visitante já dispensou antes.
 */
export function InstallPrompt() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin") ?? false;

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isAdmin) return;

    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone || localStorage.getItem(DISMISS_KEY)) return;

    // `navigator`/`matchMedia` só existem no cliente; isso precisa ser lido depois da montagem
    // (daí o efeito) para o HTML do servidor e o primeiro render do cliente baterem — é o mesmo
    // padrão do guia oficial de PWA do Next.js para este caso exato.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window));

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);

    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      clearTimeout(timer);
    };
  }, [isAdmin]);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setVisible(false);
  }

  if (isAdmin || !visible || (!isIOS && !deferredPrompt)) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-sm items-start gap-3 rounded-xl border border-gold/30 bg-popover p-3 text-sm text-popover-foreground shadow-lg">
      <Image src="/logo.jpg" alt="" width={36} height={36} className="rounded-full" />
      <div className="flex-1">
        <p className="font-medium">Instale o app da Barbearia Rodrigues</p>
        {isIOS ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Toque em <Share className="inline size-3.5 align-text-bottom" /> e depois em
            &quot;Adicionar à Tela de Início&quot;.
          </p>
        ) : (
          <Button size="sm" className="mt-2" onClick={install}>
            <Download className="size-3.5" />
            Instalar
          </Button>
        )}
      </div>
      <Button size="icon-sm" variant="ghost" onClick={dismiss} aria-label="Dispensar">
        <X className="size-4" />
      </Button>
    </div>
  );
}
