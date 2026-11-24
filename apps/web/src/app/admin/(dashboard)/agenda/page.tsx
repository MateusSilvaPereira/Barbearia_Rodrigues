"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppointments } from "@/hooks/use-appointments";
import { useBarbers } from "@/hooks/use-barbers";
import { AppointmentCard } from "@/components/admin/appointment-card";
import { NewAppointmentDialog } from "@/components/admin/new-appointment-dialog";

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00-03:00`);
  d.setDate(d.getDate() + days);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

export default function AgendaPage() {
  const [date, setDate] = useState(todayStr());
  const [barberId, setBarberId] = useState<string>("all");
  const { data: barbers } = useBarbers(false);

  const { from, to } = useMemo(() => {
    const start = new Date(`${date}T00:00:00-03:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { from: start.toISOString(), to: end.toISOString() };
  }, [date]);

  const { data: appointments, isLoading } = useAppointments({
    from,
    to,
    barberId: barberId === "all" ? undefined : barberId,
  });

  const grouped = useMemo(() => {
    if (!appointments) return [];
    if (barberId !== "all") return [{ barberName: null, items: appointments }];

    const map = new Map<string, { barberName: string; items: typeof appointments }>();
    for (const appt of appointments) {
      const key = appt.barber.id;
      if (!map.has(key)) map.set(key, { barberName: appt.barber.name, items: [] });
      map.get(key)!.items.push(appt);
    }
    return Array.from(map.values());
  }, [appointments, barberId]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Agenda</h1>
          <p className="text-sm text-muted-foreground">Agendamentos confirmados e seu status.</p>
        </div>
        <NewAppointmentDialog defaultDate={date} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="icon-sm" variant="outline" onClick={() => setDate((d) => addDays(d, -1))}>
          <ChevronLeft className="size-4" />
        </Button>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
        <Button size="icon-sm" variant="outline" onClick={() => setDate((d) => addDays(d, 1))}>
          <ChevronRight className="size-4" />
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDate(todayStr())}>
          Hoje
        </Button>

        <Select value={barberId} onValueChange={setBarberId}>
          <SelectTrigger className="ml-auto w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os barbeiros</SelectItem>
            {barbers?.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhum agendamento para este dia.
        </p>
      ) : (
        <div className="space-y-6">
          {grouped.map((group, i) => (
            <div key={group.barberName ?? i} className="space-y-2">
              {group.barberName && (
                <h2 className="text-sm font-semibold text-muted-foreground">{group.barberName}</h2>
              )}
              {group.items
                .slice()
                .sort((a, b) => a.startAt.localeCompare(b.startAt))
                .map((appt) => (
                  <AppointmentCard key={appt.id} appointment={appt} />
                ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
