"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useAddBarberTimeOff,
  useBarberTimeOff,
  useRemoveBarberTimeOff,
  useSetBarberSchedule,
  useSetBarberServices,
  useUpdateBarber,
} from "@/hooks/use-barbers";
import { useServices } from "@/hooks/use-services";
import type { Barber, ScheduleEntryInput } from "@/lib/api/barbers";
import { ApiError } from "@/lib/api-client";

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

interface DayState {
  enabled: boolean;
  startTime: string;
  endTime: string;
}

function buildInitialDays(barber: Barber): DayState[] {
  return WEEKDAYS.map((_, weekday) => {
    const existing = barber.schedules.find((s) => s.weekday === weekday);
    return {
      enabled: !!existing,
      startTime: existing?.startTime ?? "09:00",
      endTime: existing?.endTime ?? "18:00",
    };
  });
}

export function BarberDetailSheet({
  barber,
  onOpenChange,
}: {
  barber: Barber | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: services } = useServices(true);
  const setSchedule = useSetBarberSchedule();
  const setServices = useSetBarberServices();
  const { data: timeOff } = useBarberTimeOff(barber?.id);
  const addTimeOff = useAddBarberTimeOff();
  const removeTimeOff = useRemoveBarberTimeOff();
  const updateBarber = useUpdateBarber();

  const [days, setDays] = useState<DayState[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [commissionPercent, setCommissionPercent] = useState("");
  const [timeOffForm, setTimeOffForm] = useState({
    startAt: "",
    endAt: "",
    type: "DAY_OFF" as "VACATION" | "DAY_OFF" | "BLOCK",
    reason: "",
  });

  useEffect(() => {
    if (barber) {
      setDays(buildInitialDays(barber));
      setSelectedServiceIds(barber.services.map((s) => s.serviceId));
      setCommissionPercent(barber.commissionDefaultPercent ?? "");
    }
  }, [barber]);

  if (!barber) return null;

  async function saveCommission() {
    try {
      await updateBarber.mutateAsync({
        id: barber!.id,
        input: { commissionDefaultPercent: commissionPercent === "" ? null : Number(commissionPercent) },
      });
      toast.success("Comissão padrão atualizada");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar comissão");
    }
  }

  async function saveSchedule() {
    const entries: ScheduleEntryInput[] = days
      .map((d, weekday) => ({ ...d, weekday }))
      .filter((d) => d.enabled)
      .map(({ weekday, startTime, endTime }) => ({
        weekday,
        startTime,
        endTime,
        breakStart: null,
        breakEnd: null,
      }));

    try {
      await setSchedule.mutateAsync({ barberId: barber!.id, entries });
      toast.success("Jornada atualizada");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar jornada");
    }
  }

  async function saveServices() {
    try {
      await setServices.mutateAsync({ barberId: barber!.id, serviceIds: selectedServiceIds });
      toast.success("Serviços atualizados");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar serviços");
    }
  }

  async function handleAddTimeOff() {
    if (!timeOffForm.startAt || !timeOffForm.endAt) {
      toast.error("Informe início e fim do bloqueio");
      return;
    }
    try {
      await addTimeOff.mutateAsync({
        barberId: barber!.id,
        input: {
          startAt: new Date(timeOffForm.startAt).toISOString(),
          endAt: new Date(timeOffForm.endAt).toISOString(),
          type: timeOffForm.type,
          reason: timeOffForm.reason || undefined,
        },
      });
      setTimeOffForm({ startAt: "", endAt: "", type: "DAY_OFF", reason: "" });
      toast.success("Bloqueio adicionado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao adicionar bloqueio");
    }
  }

  return (
    <Sheet open={!!barber} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{barber.name}</SheetTitle>
          <SheetDescription>{barber.user.email}</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="jornada" className="px-4 pb-6">
          <TabsList className="w-full">
            <TabsTrigger value="jornada" className="flex-1">
              Jornada
            </TabsTrigger>
            <TabsTrigger value="servicos" className="flex-1">
              Serviços
            </TabsTrigger>
            <TabsTrigger value="bloqueios" className="flex-1">
              Bloqueios
            </TabsTrigger>
            <TabsTrigger value="comissao" className="flex-1">
              Comissão
            </TabsTrigger>
          </TabsList>

          <TabsContent value="jornada" className="space-y-3 pt-4">
            {days.map((day, weekday) => (
              <div key={weekday} className="flex items-center gap-3">
                <Checkbox
                  checked={day.enabled}
                  onCheckedChange={(checked) =>
                    setDays((prev) =>
                      prev.map((d, i) => (i === weekday ? { ...d, enabled: !!checked } : d)),
                    )
                  }
                />
                <span className="w-20 text-sm">{WEEKDAYS[weekday]}</span>
                <Input
                  type="time"
                  className="h-8 w-[6.5rem] sm:w-36"
                  disabled={!day.enabled}
                  value={day.startTime}
                  onChange={(e) =>
                    setDays((prev) =>
                      prev.map((d, i) => (i === weekday ? { ...d, startTime: e.target.value } : d)),
                    )
                  }
                />
                <span className="text-muted-foreground">às</span>
                <Input
                  type="time"
                  className="h-8 w-[6.5rem] sm:w-36"
                  disabled={!day.enabled}
                  value={day.endTime}
                  onChange={(e) =>
                    setDays((prev) =>
                      prev.map((d, i) => (i === weekday ? { ...d, endTime: e.target.value } : d)),
                    )
                  }
                />
              </div>
            ))}
            <Button onClick={saveSchedule} disabled={setSchedule.isPending} className="w-full">
              {setSchedule.isPending && <Loader2 className="size-4 animate-spin" />}
              Salvar jornada
            </Button>
          </TabsContent>

          <TabsContent value="servicos" className="space-y-3 pt-4">
            {services?.map((service) => (
              <Label key={service.id} className="flex items-center gap-2 font-normal">
                <Checkbox
                  checked={selectedServiceIds.includes(service.id)}
                  onCheckedChange={(checked) =>
                    setSelectedServiceIds((prev) =>
                      checked ? [...prev, service.id] : prev.filter((id) => id !== service.id),
                    )
                  }
                />
                {service.name}
              </Label>
            ))}
            <Button onClick={saveServices} disabled={setServices.isPending} className="w-full">
              {setServices.isPending && <Loader2 className="size-4 animate-spin" />}
              Salvar serviços
            </Button>
          </TabsContent>

          <TabsContent value="bloqueios" className="space-y-4 pt-4">
            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Início</Label>
                  <Input
                    type="datetime-local"
                    value={timeOffForm.startAt}
                    onChange={(e) => setTimeOffForm((p) => ({ ...p, startAt: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Fim</Label>
                  <Input
                    type="datetime-local"
                    value={timeOffForm.endAt}
                    onChange={(e) => setTimeOffForm((p) => ({ ...p, endAt: e.target.value }))}
                  />
                </div>
              </div>
              <Select
                value={timeOffForm.type}
                onValueChange={(v: "VACATION" | "DAY_OFF" | "BLOCK") =>
                  setTimeOffForm((p) => ({ ...p, type: v }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAY_OFF">Folga</SelectItem>
                  <SelectItem value="VACATION">Férias</SelectItem>
                  <SelectItem value="BLOCK">Bloqueio pontual</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Motivo (opcional)"
                value={timeOffForm.reason}
                onChange={(e) => setTimeOffForm((p) => ({ ...p, reason: e.target.value }))}
              />
              <Button size="sm" onClick={handleAddTimeOff} disabled={addTimeOff.isPending}>
                {addTimeOff.isPending && <Loader2 className="size-4 animate-spin" />}
                Adicionar bloqueio
              </Button>
            </div>

            <Separator />

            <div className="space-y-2">
              {timeOff?.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhum bloqueio cadastrado.</p>
              )}
              {timeOff?.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-md border border-border p-2 text-sm"
                >
                  <div>
                    <Badge variant="outline" className="mb-1">
                      {t.type === "VACATION" ? "Férias" : t.type === "DAY_OFF" ? "Folga" : "Bloqueio"}
                    </Badge>
                    <p className="text-muted-foreground">
                      {new Date(t.startAt).toLocaleString("pt-BR")} —{" "}
                      {new Date(t.endAt).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="destructive"
                    onClick={() => removeTimeOff.mutate({ barberId: barber.id, timeOffId: t.id })}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="comissao" className="space-y-3 pt-4">
            <p className="text-sm text-muted-foreground">
              Percentual padrão aplicado aos serviços deste barbeiro quando não houver uma regra de
              comissão mais específica cadastrada em Comissões.
            </p>
            <div>
              <Label className="mb-1.5 block">Comissão padrão (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.1"
                placeholder="Sem comissão padrão"
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
              />
            </div>
            <Button onClick={saveCommission} disabled={updateBarber.isPending} className="w-full">
              {updateBarber.isPending && <Loader2 className="size-4 animate-spin" />}
              Salvar comissão
            </Button>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
