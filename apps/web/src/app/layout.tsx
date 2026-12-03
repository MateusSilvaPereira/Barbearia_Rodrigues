import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { RegisterServiceWorker } from "@/components/register-service-worker";
import { InstallPrompt } from "@/components/install-prompt";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Barbearia Rodrigues",
    template: "%s | Barbearia Rodrigues",
  },
  description:
    "Agende seu horário, conheça nossos barbeiros e serviços. Barbearia Rodrigues — cortes masculinos, barba e cuidados pessoais.",
  // `app/manifest.ts` já injeta <link rel="manifest"> automaticamente (convenção do Next.js).
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F5F3" },
    { media: "(prefers-color-scheme: dark)", color: "#17181B" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
        <RegisterServiceWorker />
        <InstallPrompt />
      </body>
    </html>
  );
}
