"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TimeSlotPicker } from "@/components/booking/time-slot-picker";
import { useServices } from "@/hooks/use-services";
import { useBarbers } from "@/hooks/use-barbers";
import { useCreateAppointmentAsStaff } from "@/hooks/use-appointments";
import { ApiError } from "@/lib/api-client";

export function NewAppointmentDialog({ defaultDate }: { defaultDate: string }) {
  const [open, setOpen] = useState(false);
  const { data: services } = useServices(false);
  const { data: barbers } = useBarbers(false);
  const createAppointment = useCreateAppointmentAsStaff();

  const [serviceId, setServiceId] = useState<string>();
  const [barberId, setBarberId] = useState<string>();
  const [date, setDate] = useState(defaultDate);
  const [selectedSlot, setSelectedSlot] = useState<string>();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  function reset() {
    setServiceId(undefined);
    setBarberId(undefined);
    setSelectedSlot(undefined);
    setCustomerName("");
    setCustomerPhone("");
    setDate(defaultDate);
  }

  async function handleSubmit() {
    if (!serviceId || !selectedSlot || !customerName || !customerPhone) {
      toast.error("Preencha serviço, data/hora e dados do cliente");
      return;
    }
    try {
      await createAppointment.mutateAsync({
        serviceIds: [serviceId],
        barberId,
        startAt: selectedSlot,
        customerName,
        customerPhone,
      });
      toast.success("Agendamento criado");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar agendamento");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Novo agendamento
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo agendamento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Serviço</Label>
              <Select value={serviceId} onValueChange={(v) => { setServiceId(v); setSelectedSlot(undefined); }}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {services?.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Barbeiro</Label>
              <Select
                value={barberId ?? "any"}
                onValueChange={(v) => { setBarberId(v === "any" ? undefined : v); setSelectedSlot(undefined); }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Qualquer disponível</SelectItem>
                  {barbers?.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="mb-1.5 block">Data</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setSelectedSlot(undefined);
              }}
            />
          </div>

          <div>
            <Label className="mb-1.5 block">Horário</Label>
            <TimeSlotPicker
              serviceIds={serviceId ? [serviceId] : undefined}
              barberId={barberId}
              date={date}
              selected={selectedSlot}
              onSelect={(startAt, resolvedBarberId) => {
                setSelectedSlot(startAt);
                if (!barberId) setBarberId(resolvedBarberId);
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Nome do cliente</Label>
              <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Telefone</Label>
              <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createAppointment.isPending}>
            {createAppointment.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar agendamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
