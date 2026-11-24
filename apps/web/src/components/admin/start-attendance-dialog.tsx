"use client";

import { useMemo, useState } from "react";
import { Loader2, Play } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppointments } from "@/hooks/use-appointments";
import { useWaitlist } from "@/hooks/use-waitlist";
import { useBarbers } from "@/hooks/use-barbers";
import { useStartAttendance } from "@/hooks/use-attendance";
import { ApiError } from "@/lib/api-client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function todayRangeIso() {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { from: start.toISOString(), to: end.toISOString() };
}

export function StartAttendanceDialog() {
  const [open, setOpen] = useState(false);
  const { from, to } = useMemo(todayRangeIso, []);
  const { data: appointments } = useAppointments({ from, to });
  const { data: waitlist } = useWaitlist();
  const { data: barbers } = useBarbers(false);
  const startAttendance = useStartAttendance();
  const [waitlistBarber, setWaitlistBarber] = useState<Record<string, string>>({});

  const readyAppointments = appointments?.filter((a) =>
    ["CONFIRMED", "AWAITING_CUSTOMER"].includes(a.status),
  );
  const waitingEntries = waitlist?.filter((w) => w.status === "WAITING");

  async function handleStartFromAppointment(appointmentId: string) {
    try {
      await startAttendance.mutateAsync({ appointmentId });
      toast.success("Atendimento iniciado");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao iniciar atendimento");
    }
  }

  async function handleStartFromWaitlist(waitlistEntryId: string, fallbackBarberId?: string) {
    const barberId = waitlistBarber[waitlistEntryId] ?? fallbackBarberId;
    if (!barberId) {
      toast.error("Selecione o barbeiro responsável");
      return;
    }
    try {
      await startAttendance.mutateAsync({ waitlistEntryId, barberId });
      toast.success("Atendimento iniciado");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao iniciar atendimento");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Play className="size-4" />
          Iniciar atendimento
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Iniciar atendimento</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="agenda">
          <TabsList className="w-full">
            <TabsTrigger value="agenda" className="flex-1">
              Da agenda de hoje
            </TabsTrigger>
            <TabsTrigger value="fila" className="flex-1">
              Da fila de espera
            </TabsTrigger>
          </TabsList>

          <TabsContent value="agenda" className="space-y-2 pt-3">
            {readyAppointments?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhum agendamento confirmado pronto para iniciar hoje.
              </p>
            )}
            {readyAppointments?.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-md border border-border p-2 text-sm"
              >
                <div>
                  <p className="font-medium">{a.customer.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(a.startAt).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "America/Sao_Paulo",
                    })}{" "}
                    · {a.barber.name}
                  </p>
                </div>
                <Button size="sm" onClick={() => handleStartFromAppointment(a.id)} disabled={startAttendance.isPending}>
                  {startAttendance.isPending && <Loader2 className="size-3.5 animate-spin" />}
                  Iniciar
                </Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="fila" className="space-y-2 pt-3">
            {waitingEntries?.length === 0 && (
              <p className="text-sm text-muted-foreground">Ninguém aguardando na fila.</p>
            )}
            {waitingEntries?.map((w) => (
              <div key={w.id} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                <div className="flex-1">
                  <p className="font-medium">{w.customer.name}</p>
                  <p className="text-xs text-muted-foreground">{w.service?.name ?? "Qualquer serviço"}</p>
                </div>
                <Select
                  value={waitlistBarber[w.id] ?? w.barber?.id}
                  onValueChange={(v) => setWaitlistBarber((prev) => ({ ...prev, [w.id]: v }))}
                >
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="Barbeiro" />
                  </SelectTrigger>
                  <SelectContent>
                    {barbers?.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  onClick={() => handleStartFromWaitlist(w.id, w.barber?.id)}
                  disabled={startAttendance.isPending}
                >
                  Iniciar
                </Button>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
