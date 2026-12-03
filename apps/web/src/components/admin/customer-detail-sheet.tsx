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
import { useAdjustLoyalty } from "@/hooks/use-loyalty";
import { useConsumePackageBalance } from "@/hooks/use-packages";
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
  const adjustLoyalty = useAdjustLoyalty();
  const consumePackageBalance = useConsumePackageBalance();

  const [notes, setNotes] = useState("");
  const [preferences, setPreferences] = useState("");
  const [loyaltyAdjustment, setLoyaltyAdjustment] = useState("");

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

  async function consumePackage(balanceId: string) {
    try {
      await consumePackageBalance.mutateAsync(balanceId);
      toast.success("Uso registrado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao registrar uso");
    }
  }

  async function applyLoyaltyAdjustment() {
    if (!customerId || !loyaltyAdjustment) return;
    const points = Number(loyaltyAdjustment);
    if (!points) {
      toast.error("Informe uma quantidade de pontos diferente de zero");
      return;
    }
    try {
      await adjustLoyalty.mutateAsync({
        customerId,
        input: { points, description: points > 0 ? "Ajuste manual (crédito)" : "Ajuste manual (débito)" },
      });
      setLoyaltyAdjustment("");
      toast.success("Saldo de fidelidade ajustado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao ajustar pontos");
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

              <div className="space-y-3">
                <p className="text-sm font-semibold text-muted-foreground">Fidelidade</p>
                <div className="flex items-center justify-between rounded-md border border-border p-2 text-sm">
                  <span>Saldo de pontos</span>
                  <Badge variant="outline" className={STATUS_COLOR.success}>
                    {customer.loyaltyAccount?.pointsBalance ?? 0} pts
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Ex.: 50 ou -20"
                    value={loyaltyAdjustment}
                    onChange={(e) => setLoyaltyAdjustment(e.target.value)}
                  />
                  <Button size="sm" onClick={applyLoyaltyAdjustment} disabled={adjustLoyalty.isPending}>
                    {adjustLoyalty.isPending && <Loader2 className="size-3.5 animate-spin" />}
                    Ajustar
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-semibold text-muted-foreground">Pacotes</p>
                {customer.packageBalances.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum pacote ativo.</p>
                )}
                {customer.packageBalances.map((b) => {
                  const expired = !!b.expiresAt && new Date(b.expiresAt) < new Date();
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-md border border-border p-2 text-sm"
                    >
                      <div>
                        <p>{b.package.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.expiresAt
                            ? `${expired ? "Venceu em" : "Válido até"} ${new Date(b.expiresAt).toLocaleDateString("pt-BR")}`
                            : "Sem validade"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={b.usesRemaining > 0 && !expired ? STATUS_COLOR.success : STATUS_COLOR.muted}
                        >
                          {b.usesRemaining} uso(s)
                        </Badge>
                        {b.usesRemaining > 0 && !expired && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => consumePackage(b.id)}
                            disabled={consumePackageBalance.isPending}
                          >
                            Registrar uso
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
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
