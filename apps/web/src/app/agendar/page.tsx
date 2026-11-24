"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, Clock, Scissors, User } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeSlotPicker } from "@/components/booking/time-slot-picker";
import { ImageCarousel } from "@/components/booking/image-carousel";
import { useServices } from "@/hooks/use-services";
import { useBarbers } from "@/hooks/use-barbers";
import { useMyProfile } from "@/hooks/use-customers";
import { bookAppointment } from "@/lib/api/appointments";
import { ApiError } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import type { Barber } from "@/lib/api/barbers";

type Step = "service" | "barber" | "datetime" | "details" | "done";

const STEPS: { key: Step; label: string }[] = [
  { key: "service", label: "Serviços" },
  { key: "barber", label: "Profissional" },
  { key: "datetime", label: "Data" },
  { key: "details", label: "Confirmar" },
];

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AgendarPage() {
  const authUser = useAuthStore((s) => s.user);
  const isLoggedInCustomer = !!authUser?.customerId;
  const { data: profile } = useMyProfile(isLoggedInCustomer);

  const { data: services, isLoading: loadingServices } = useServices(false);
  const { data: barbers, isLoading: loadingBarbers } = useBarbers(false);

  const [step, setStep] = useState<Step>("service");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [barberId, setBarberId] = useState<string | undefined>();
  const [date, setDate] = useState(todayStr());
  const [slot, setSlot] = useState<string>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ startAt: string; barberName: string } | null>(null);

  const selectedServices = useMemo(
    () => services?.filter((s) => selectedServiceIds.includes(s.id)) ?? [],
    [services, selectedServiceIds],
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + Number(s.price), 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0);

  const eligibleBarbers = useMemo(() => {
    if (selectedServiceIds.length === 0 || !barbers) return [];
    return barbers.filter((b) => selectedServiceIds.every((id) => b.services.some((s) => s.serviceId === id)));
  }, [selectedServiceIds, barbers]);

  const effectiveName = isLoggedInCustomer ? (profile?.name ?? authUser?.name ?? "") : name;
  const effectivePhone = isLoggedInCustomer ? (profile?.phone ?? "") : phone;
  const stepIndex = STEPS.findIndex((s) => s.key === step);

  function toggleService(id: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
    setBarberId(undefined);
    setSlot(undefined);
  }

  async function handleConfirm() {
    if (selectedServiceIds.length === 0 || !slot || !effectiveName || !effectivePhone) {
      toast.error("Preencha seus dados para confirmar");
      return;
    }
    setSubmitting(true);
    try {
      const appointment = await bookAppointment({
        serviceIds: selectedServiceIds,
        barberId,
        startAt: slot,
        customerName: effectiveName,
        customerPhone: effectivePhone,
      });
      setConfirmed({ startAt: appointment.startAt, barberName: appointment.barber.name });
      setStep("done");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível confirmar o agendamento");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-lg flex-col px-4 py-6 pb-28">
      <div className="mb-6 flex items-center gap-3">
        {step !== "service" && step !== "done" && (
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => {
              if (step === "barber") setStep("service");
              else if (step === "datetime") setStep(eligibleBarbers.length > 0 ? "barber" : "service");
              else if (step === "details") setStep("datetime");
            }}
          >
            <ArrowLeft className="size-4" />
          </Button>
        )}
        <div>
          <h1 className="font-heading text-lg font-semibold">Agendar horário</h1>
          {isLoggedInCustomer && step === "service" && (
            <p className="text-xs text-muted-foreground">
              Olá, {(profile?.name ?? authUser?.name ?? "").split(" ")[0]} — vamos marcar seu próximo horário
            </p>
          )}
        </div>
      </div>

      {step !== "done" && (
        <div className="mb-6 flex items-center gap-1.5">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex flex-1 items-center gap-1.5">
              <div
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                  i < stepIndex
                    ? "bg-success/15 text-success"
                    : i === stepIndex
                      ? "bg-gold text-background"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {i < stepIndex ? <Check className="size-3.5" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn("h-0.5 flex-1 rounded-full", i < stepIndex ? "bg-success/40" : "bg-muted")} />
              )}
            </div>
          ))}
        </div>
      )}

      {step === "service" && (
        <div className="space-y-6">
          <ImageCarousel
            slides={[
              { src: "/images/hero-corte.jpg", alt: "Corte masculino na Barbearia Rodrigues", caption: "Cortes com acabamento impecável" },
              { src: "/images/barba-navalha.jpg", alt: "Acabamento de barba na navalha", caption: "Barba feita na navalha" },
            ]}
          />

          {!loadingBarbers && barbers && barbers.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Nossa equipe
              </p>
              <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {barbers.map((b) => (
                  <div key={b.id} className="flex shrink-0 flex-col items-center gap-1.5 text-center">
                    <Avatar className="size-14 ring-2 ring-gold/30">
                      <AvatarFallback className="bg-gold/15 text-base font-semibold text-gold">
                        {initials(b.name)}
                      </AvatarFallback>
                    </Avatar>
                    <p className="w-16 truncate text-xs font-medium">{b.name.split(" ")[0]}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Escolha um ou mais serviços
            </p>
            <div className="space-y-2">
              {loadingServices ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
              ) : services?.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum serviço disponível para agendamento online no momento.
                </p>
              ) : (
                services?.map((s) => {
                  const checked = selectedServiceIds.includes(s.id);
                  return (
                    <Card
                      key={s.id}
                      className={cn(
                        "cursor-pointer transition-all",
                        checked ? "border-gold bg-gold/5 shadow-sm" : "hover:border-gold/40",
                      )}
                      onClick={() => toggleService(s.id)}
                    >
                      <CardContent className="flex items-center gap-3 py-4">
                        <div
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                            checked ? "border-gold bg-gold text-background" : "border-border",
                          )}
                        >
                          {checked && <Check className="size-3.5" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{s.durationMinutes} min</p>
                        </div>
                        <span className="font-semibold text-gold">{money(Number(s.price))}</span>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </div>

          {selectedServiceIds.length > 0 && (
            <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 p-4 backdrop-blur">
              <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
                <div className="text-sm">
                  <p className="font-medium">
                    {selectedServiceIds.length} serviço{selectedServiceIds.length > 1 ? "s" : ""} · {totalDuration} min
                  </p>
                  <p className="text-xs text-muted-foreground">Total {money(totalPrice)}</p>
                </div>
                <Button onClick={() => setStep("barber")}>Continuar</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === "barber" && selectedServiceIds.length > 0 && (
        <div className="space-y-2">
          <Card
            className="cursor-pointer border-dashed hover:border-gold/40"
            onClick={() => {
              setBarberId(undefined);
              setStep("datetime");
            }}
          >
            <CardContent className="flex items-center gap-3 py-4">
              <Avatar className="size-9">
                <AvatarFallback>
                  <User className="size-4" />
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">Qualquer profissional disponível</span>
            </CardContent>
          </Card>
          {loadingBarbers ? (
            <Skeleton className="h-16 w-full" />
          ) : eligibleBarbers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Nenhum profissional específico atende essa combinação de serviços — escolha
              &quot;qualquer profissional&quot; para ver os próximos horários disponíveis.
            </p>
          ) : (
            eligibleBarbers.map((b: Barber) => (
              <Card
                key={b.id}
                className="cursor-pointer hover:border-gold/40"
                onClick={() => {
                  setBarberId(b.id);
                  setStep("datetime");
                }}
              >
                <CardContent className="flex items-center gap-3 py-4">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-gold/15 text-gold">{initials(b.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{b.name}</p>
                    {b.specialties.length > 0 && (
                      <p className="text-xs text-muted-foreground">{b.specialties.join(", ")}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {step === "datetime" && selectedServiceIds.length > 0 && (
        <div className="space-y-4">
          <div>
            <Label className="mb-1.5 block">Data</Label>
            <Input
              type="date"
              min={todayStr()}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setSlot(undefined);
              }}
            />
          </div>
          <div>
            <Label className="mb-2 flex items-center gap-1.5">
              <Clock className="size-3.5" /> Horários disponíveis
            </Label>
            <TimeSlotPicker
              serviceIds={selectedServiceIds}
              barberId={barberId}
              date={date}
              selected={slot}
              onSelect={(startAt) => setSlot(startAt)}
            />
          </div>
          <Button className="w-full" disabled={!slot} onClick={() => setStep("details")}>
            Continuar
          </Button>
        </div>
      )}

      {step === "details" && selectedServiceIds.length > 0 && slot && (
        <div className="space-y-4">
          <Card className="bg-muted/40">
            <CardContent className="space-y-2 py-4 text-sm">
              {selectedServices.map((s) => (
                <div key={s.id} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Scissors className="size-3.5 text-gold" /> {s.name}
                  </span>
                  <span className="text-muted-foreground">{money(Number(s.price))}</span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-2 font-semibold">
                <span>Total</span>
                <span>{money(totalPrice)}</span>
              </div>
              <p className="text-muted-foreground">
                {new Date(slot).toLocaleString("pt-BR", {
                  dateStyle: "full",
                  timeStyle: "short",
                  timeZone: "America/Sao_Paulo",
                })}
              </p>
            </CardContent>
          </Card>

          {isLoggedInCustomer ? (
            <Card className="border-success/30 bg-success/5">
              <CardContent className="flex items-center gap-3 py-4">
                <CheckCircle2 className="size-5 shrink-0 text-success" />
                <div className="text-sm">
                  <p className="font-medium">{effectiveName}</p>
                  <p className="text-xs text-muted-foreground">{effectivePhone}</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div>
                <Label className="mb-1.5 block">Nome completo</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Telefone / WhatsApp</Label>
                <PhoneInput value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </>
          )}

          <Button className="w-full" onClick={handleConfirm} disabled={submitting}>
            Confirmar agendamento
          </Button>
        </div>
      )}

      {step === "done" && confirmed && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-7" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-semibold">Agendamento confirmado!</h2>
            <p className="text-sm text-muted-foreground">
              {new Date(confirmed.startAt).toLocaleString("pt-BR", {
                dateStyle: "full",
                timeStyle: "short",
                timeZone: "America/Sao_Paulo",
              })}{" "}
              com {confirmed.barberName}
            </p>
          </div>

          {isLoggedInCustomer ? (
            <Button asChild className="w-full">
              <Link href="/conta">Ver meus agendamentos</Link>
            </Button>
          ) : (
            <Card className="w-full border-gold/20 bg-gold/5 text-left">
              <CardContent className="space-y-2 py-4">
                <p className="text-sm font-medium">Quer acompanhar seus agendamentos?</p>
                <p className="text-xs text-muted-foreground">
                  Crie uma conta com o mesmo telefone para ver seu histórico e cancelar pelo site, sem
                  precisar ligar.
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href="/conta/cadastro">Criar minha conta</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          <Button asChild variant="outline">
            <Link href="/">Voltar ao início</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
