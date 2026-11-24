"use client";

import { useState } from "react";
import { CalendarClock, MoreVertical } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TimeSlotPicker } from "@/components/booking/time-slot-picker";
import { useCancelAppointment, useRescheduleAppointment, useUpdateAppointmentStatus } from "@/hooks/use-appointments";
import type { Appointment, AppointmentStatus } from "@/lib/api/appointments";
import { ApiError } from "@/lib/api-client";
import { APPOINTMENT_STATUS_CLASSES, APPOINTMENT_STATUS_LABELS } from "@/lib/appointment-status";

const NEXT_STATUSES: Record<AppointmentStatus, AppointmentStatus[]> = {
  REQUESTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["AWAITING_CUSTOMER", "IN_PROGRESS", "CANCELLED", "NO_SHOW"],
  AWAITING_CUSTOMER: ["IN_PROGRESS", "CANCELLED", "NO_SHOW"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

export function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const updateStatus = useUpdateAppointmentStatus();
  const cancelAppointment = useCancelAppointment();
  const rescheduleAppointment = useRescheduleAppointment();

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState(appointment.startAt.slice(0, 10));
  const [newSlot, setNewSlot] = useState<string>();

  const serviceIds = appointment.items.map((i) => i.service.id);

  async function handleStatusChange(status: AppointmentStatus) {
    try {
      await updateStatus.mutateAsync({ id: appointment.id, status });
      toast.success(`Status atualizado para "${APPOINTMENT_STATUS_LABELS[status]}"`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao atualizar status");
    }
  }

  async function handleCancel() {
    try {
      await cancelAppointment.mutateAsync({ id: appointment.id, reason: "Cancelado pela equipe" });
      toast.success("Agendamento cancelado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar");
    }
  }

  async function handleReschedule() {
    if (!newSlot) {
      toast.error("Escolha um novo horário");
      return;
    }
    try {
      await rescheduleAppointment.mutateAsync({ id: appointment.id, startAt: newSlot });
      toast.success("Agendamento remarcado");
      setRescheduleOpen(false);
      setNewSlot(undefined);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao remarcar");
    }
  }

  const canModify = !["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appointment.status);

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">
            {formatTime(appointment.startAt)}–{formatTime(appointment.endAt)}
          </span>
          <Badge variant="outline" className={APPOINTMENT_STATUS_CLASSES[appointment.status]}>
            {APPOINTMENT_STATUS_LABELS[appointment.status]}
          </Badge>
        </div>
        <p className="truncate text-sm">{appointment.customer.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {appointment.items.map((i) => i.service.name).join(", ")} · {appointment.barber.name}
        </p>
      </div>

      {canModify && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost">
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {NEXT_STATUSES[appointment.status].map((status) => (
              <DropdownMenuItem key={status} onClick={() => handleStatusChange(status)}>
                Marcar como {APPOINTMENT_STATUS_LABELS[status]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setRescheduleOpen(true)}>
              <CalendarClock className="size-4" />
              Remarcar
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleCancel}>
              Cancelar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remarcar agendamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="date"
              value={newDate}
              onChange={(e) => {
                setNewDate(e.target.value);
                setNewSlot(undefined);
              }}
            />
            <TimeSlotPicker
              serviceIds={serviceIds}
              barberId={appointment.barber.id}
              date={newDate}
              selected={newSlot}
              onSelect={(startAt) => setNewSlot(startAt)}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleReschedule} disabled={rescheduleAppointment.isPending}>
              Confirmar remarcação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
