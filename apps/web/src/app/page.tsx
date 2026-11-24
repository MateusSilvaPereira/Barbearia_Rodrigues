import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, MessageCircle, Mail, CalendarCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getBusinessSettings } from "@/lib/api/business-settings";

export default async function Home() {
  const settings = await getBusinessSettings().catch(() => null);
  const name = settings?.name ?? "Barbearia Rodrigues";

  const contactItems = [
    { icon: MapPin, value: settings?.address },
    { icon: Phone, value: settings?.phone },
    { icon: MessageCircle, value: settings?.whatsapp },
    { icon: Mail, value: settings?.email },
  ].filter((item) => item.value);

  return (
    <div className="flex flex-1 flex-col bg-background">
      <header className="flex h-20 items-center justify-between px-4 sm:px-8">
        <div className="flex items-center gap-2">
          <Image
            src="/logo.jpg"
            alt={name}
            width={60}
            height={60}
            className="rounded-full border border-gold/30"
            priority
          />
          <span className="font-heading text-base font-semibold">{name}</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/conta/login"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Minha conta
          </Link>
          <Link
            href="/admin/login"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Acesso da equipe
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-6 py-16 sm:grid-cols-2 sm:py-24">
          <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
            <Image
              src="/logo.jpg"
              alt={name}
              width={128}
              height={128}
              className="rounded-full border-2 border-gold/40 shadow-lg"
              priority
            />

            <Badge variant="outline" className="border-gold/40 text-gold">
              Cortes masculinos · Barba · Cuidados pessoais
            </Badge>

            <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
              {name}
            </h1>

            {settings?.description && (
              <p className="max-w-xl text-pretty text-muted-foreground sm:text-lg">
                {settings.description}
              </p>
            )}

            <Button asChild size="lg" className="gap-2">
              <Link href="/agendar">
                <CalendarCheck className="size-4" />
                Agendar horário
              </Link>
            </Button>

            {contactItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground sm:justify-start">
                {contactItems.map(({ icon: Icon, value }, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <Icon className="size-4 text-gold" />
                    {value}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="relative hidden aspect-[4/5] overflow-hidden rounded-2xl border border-gold/20 shadow-lg sm:block">
            <Image
              src="/images/hero-corte.jpg"
              alt={`Barbeiro atendendo um cliente na ${name}`}
              fill
              sizes="(min-width: 640px) 40vw, 0px"
              className="object-cover"
              priority
            />
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 px-6 py-16">
          <div className="relative mx-auto aspect-[21/9] w-full max-w-5xl overflow-hidden rounded-xl border border-border">
            <Image
              src="/images/barba-navalha.jpg"
              alt="Acabamento de barba na navalha"
              fill
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="object-cover"
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-6 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {name}
      </footer>
    </div>
  );
}
