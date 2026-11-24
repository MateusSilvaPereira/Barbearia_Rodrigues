"use client";

import { useQuery } from "@tanstack/react-query";
import { getAvailability } from "@/lib/api/appointments";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface TimeSlotPickerProps {
  serviceIds: string[] | undefined;
  barberId?: string;
  date: string | undefined;
  selected?: string;
  onSelect: (startAt: string, barberId: string) => void;
}

export function TimeSlotPicker({ serviceIds, barberId, date, selected, onSelect }: TimeSlotPickerProps) {
  const { data: slots, isLoading } = useQuery({
    queryKey: ["availability", serviceIds, date, barberId],
    queryFn: () => getAvailability({ serviceIds: serviceIds as string[], date: date as string, barberId }),
    enabled: !!serviceIds?.length && !!date,
  });

  if (!serviceIds?.length || !date) {
    return <p className="text-sm text-muted-foreground">Escolha o serviço e a data.</p>;
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (!slots || slots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum horário disponível nesta data. Tente outra data.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((slot) => {
        const time = new Date(slot.startAt).toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Sao_Paulo",
        });
        const isSelected = selected === slot.startAt;
        return (
          <Button
            key={slot.startAt}
            type="button"
            size="sm"
            variant={isSelected ? "default" : "outline"}
            onClick={() => onSelect(slot.startAt, barberId ?? slot.barberIds[0])}
          >
            {time}
          </Button>
        );
      })}
    </div>
  );
}
