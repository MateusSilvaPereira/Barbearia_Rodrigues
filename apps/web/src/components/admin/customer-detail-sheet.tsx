"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCustomer, useUpdateCustomer } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { APPOINTMENT_STATUS_CLASSES, APPOINTMENT_STATUS_LABELS } from "@/lib/appointment-status";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function CustomerDetailSheet({
  customerId,
  onOpenChange,
}: {
  customerId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: customer, isLoading } = useCustomer(customerId ?? undefined);
  const updateCustomer = useUpdateCustomer();

  const [notes, setNotes] = useState("");
  const [preferences, setPreferences] = useState("");

  useEffect(() => {
    if (customer) {
      setNotes(customer.notes ?? "");
      setPreferences(customer.preferences ?? "");
    }
  }, [customer]);

  async function saveNotes() {
    if (!customerId) return;
    try {
      await updateCustomer.mutateAsync({ id: customerId, input: { notes, preferences } });
      toast.success("Observações salvas");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar");
    }
  }

  return (
    <Sheet open={!!customerId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {isLoading || !customer ? (
          <div className="p-4 text-sm text-muted-foreground">Carregando...</div>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>{customer.name}</SheetTitle>
              <SheetDescription>{customer.phone}</SheetDescription>
            </SheetHeader>

            <div className="space-y-6 px-4 pb-6">
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Visitas</p>
                  <p className="font-medium">{customer.completedCount}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total gasto</p>
                  <p className="font-medium">{money(customer.totalSpent)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ticket médio</p>
                  <p className="font-medium">{money(customer.averageTicket)}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div>
                  <Label className="mb-1.5 block">Preferências</Label>
                  <Input value={preferences} onChange={(e) => setPreferences(e.target.value)} />
                </div>
                <div>
                  <Label className="mb-1.5 block">Observações internas</Label>
                  <Textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Nunca é exibido ao cliente"
                  />
                </div>
                <Button size="sm" onClick={saveNotes} disabled={updateCustomer.isPending}>
                  {updateCustomer.isPending && <Loader2 className="size-3.5 animate-spin" />}
                  Salvar
                </Button>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-semibold text-muted-foreground">Histórico de agendamentos</p>
                {customer.appointments.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum agendamento ainda.</p>
                )}
                {customer.appointments.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-md border border-border p-2 text-sm"
                  >
                    <div>
                      <p>{new Date(a.startAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.items.map((i) => i.service.name).join(", ")} · {a.barber.name}
                      </p>
                    </div>
                    <Badge variant="outline" className={APPOINTMENT_STATUS_CLASSES[a.status] ?? STATUS_COLOR.muted}>
                      {APPOINTMENT_STATUS_LABELS[a.status] ?? a.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
