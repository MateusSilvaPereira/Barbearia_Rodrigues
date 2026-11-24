"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePaymentMethods } from "@/hooks/use-payment-methods";
import { useFinalizeAttendanceSale } from "@/hooks/use-sales";
import { useAttendanceDetail } from "@/hooks/use-attendance";
import { ApiError } from "@/lib/api-client";

function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

interface PaymentRow {
  paymentMethodId: string;
  amount: string;
}

export function CheckoutDialog({
  attendanceId,
  onOpenChange,
  onDone,
}: {
  attendanceId: string | null;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const { data: attendance } = useAttendanceDetail(attendanceId ?? undefined);
  const { data: paymentMethods } = usePaymentMethods();
  const finalize = useFinalizeAttendanceSale();

  const [discount, setDiscount] = useState("0");
  const [tip, setTip] = useState("0");
  const [rows, setRows] = useState<PaymentRow[]>([{ paymentMethodId: "", amount: "" }]);

  const subtotal = attendance ? Number(attendance.totalAmount) : 0;
  const total = Math.max(subtotal - Number(discount || 0), 0);
  const dueTotal = total + Number(tip || 0);
  const paidTotal = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const remaining = Number((dueTotal - paidTotal).toFixed(2));

  useEffect(() => {
    if (attendanceId) {
      setDiscount("0");
      setTip("0");
      setRows([{ paymentMethodId: "", amount: "" }]);
    }
  }, [attendanceId]);

  function updateRow(index: number, patch: Partial<PaymentRow>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, { paymentMethodId: "", amount: remaining > 0 ? remaining.toFixed(2) : "" }]);
  }

  function fillFirstRow() {
    if (rows.length === 1 && !rows[0].amount) {
      updateRow(0, { amount: dueTotal.toFixed(2) });
    }
  }

  async function handleSubmit() {
    if (!attendanceId) return;
    if (remaining !== 0) {
      toast.error(`Os pagamentos precisam somar ${money(dueTotal)} (faltam ${money(remaining)})`);
      return;
    }
    if (rows.some((r) => !r.paymentMethodId)) {
      toast.error("Selecione a forma de pagamento em todas as linhas");
      return;
    }
    try {
      await finalize.mutateAsync({
        attendanceId,
        input: {
          discount: Number(discount) || 0,
          tip: Number(tip) || 0,
          payments: rows.map((r) => ({ paymentMethodId: r.paymentMethodId, amount: Number(r.amount) })),
        },
      });
      toast.success("Venda concluída");
      onOpenChange(false);
      onDone?.();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao finalizar a venda");
    }
  }

  return (
    <Dialog open={!!attendanceId} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Faturar comanda</DialogTitle>
        </DialogHeader>

        {attendance && (
          <div className="space-y-4">
            <div className="space-y-1 text-sm">
              {attendance.items
                .filter((i) => !i.cancelledAt)
                .map((i) => (
                  <div key={i.id} className="flex justify-between text-muted-foreground">
                    <span>
                      {i.quantity}x {i.service?.name ?? i.product?.name}
                    </span>
                    <span>{money(Number(i.totalPrice))}</span>
                  </div>
                ))}
              <div className="flex justify-between border-t border-border pt-1 font-medium">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1.5 block">Desconto</Label>
                <Input type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Gorjeta</Label>
                <Input type="number" min={0} step="0.01" value={tip} onChange={(e) => setTip(e.target.value)} />
              </div>
            </div>

            <div className="flex justify-between text-sm font-semibold">
              <span>Total a pagar</span>
              <span>{money(dueTotal)}</span>
            </div>

            <div className="space-y-2">
              <Label>Pagamento</Label>
              {rows.map((row, index) => (
                <div key={index} className="flex gap-2">
                  <Select
                    value={row.paymentMethodId}
                    onValueChange={(v) => updateRow(index, { paymentMethodId: v })}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Forma de pagamento" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods?.map((pm) => (
                        <SelectItem key={pm.id} value={pm.id}>
                          {pm.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    className="w-28"
                    value={row.amount}
                    onFocus={fillFirstRow}
                    onChange={(e) => updateRow(index, { amount: e.target.value })}
                  />
                  {rows.length > 1 && (
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={addRow}>
                <Plus className="size-3.5" />
                Dividir pagamento
              </Button>
            </div>

            <p className={`text-sm ${remaining === 0 ? "text-success" : "text-destructive"}`}>
              {remaining === 0 ? "Pagamento completo" : `Faltam ${money(remaining)}`}
            </p>
          </div>
        )}

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={finalize.isPending || !attendance}>
            {finalize.isPending && <Loader2 className="size-4 animate-spin" />}
            Confirmar pagamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
