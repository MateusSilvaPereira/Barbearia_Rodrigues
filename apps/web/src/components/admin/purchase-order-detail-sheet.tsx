"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useCancelPurchaseOrder,
  useConfirmPurchaseOrder,
  usePurchaseOrder,
  useReceivePurchaseOrder,
} from "@/hooks/use-purchase-orders";
import { ApiError } from "@/lib/api-client";
import { PURCHASE_ORDER_STATUS_CLASSES, PURCHASE_ORDER_STATUS_LABELS } from "@/lib/purchase-order-status";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function PurchaseOrderDetailSheet({
  orderId,
  onOpenChange,
}: {
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: order } = usePurchaseOrder(orderId ?? undefined);
  const confirmOrder = useConfirmPurchaseOrder();
  const cancelOrder = useCancelPurchaseOrder();
  const receiveOrder = useReceivePurchaseOrder();
  const [receiving, setReceiving] = useState<Record<string, string>>({});

  if (!order) return null;

  const canReceive = ["DRAFT", "ORDERED", "PARTIALLY_RECEIVED"].includes(order.status);

  async function handleConfirm() {
    try {
      await confirmOrder.mutateAsync(order!.id);
      toast.success("Pedido confirmado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao confirmar pedido");
    }
  }

  async function handleCancel() {
    try {
      await cancelOrder.mutateAsync(order!.id);
      toast.success("Pedido cancelado");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar pedido");
    }
  }

  async function handleReceive() {
    const items = Object.entries(receiving)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([itemId, qty]) => ({ itemId, receivedQuantity: Number(qty) }));
    if (items.length === 0) {
      toast.error("Informe a quantidade recebida de ao menos um item");
      return;
    }
    try {
      await receiveOrder.mutateAsync({ id: order!.id, items });
      toast.success("Recebimento registrado — estoque atualizado");
      setReceiving({});
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao registrar recebimento");
    }
  }

  return (
    <Sheet open={!!orderId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{order.supplier.name}</SheetTitle>
          <SheetDescription>
            <Badge variant="outline" className={PURCHASE_ORDER_STATUS_CLASSES[order.status] ?? STATUS_COLOR.muted}>
              {PURCHASE_ORDER_STATUS_LABELS[order.status] ?? order.status}
            </Badge>
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-6">
          <div className="space-y-2">
            {order.items.map((item) => {
              const pending = Number(item.quantity) - Number(item.receivedQuantity);
              return (
                <div key={item.id} className="rounded-md border border-border p-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{item.product.name}</span>
                    <span>{money(item.unitCost)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Pedido: {item.quantity} {item.product.unit} · Recebido: {item.receivedQuantity}{" "}
                    {item.product.unit}
                  </p>
                  {canReceive && pending > 0 && (
                    <Input
                      type="number"
                      min={0}
                      max={pending}
                      step="0.001"
                      placeholder={`Receber agora (máx. ${pending})`}
                      className="mt-1.5 h-8"
                      value={receiving[item.id] ?? ""}
                      onChange={(e) => setReceiving((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Frete</span>
            <span>{money(order.freight)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Desconto</span>
            <span>-{money(order.discount)}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold">
            <span>Total</span>
            <span>{money(order.totalCost)}</span>
          </div>
        </div>

        <SheetFooter className="flex-row gap-2">
          {order.status === 'DRAFT' && (
            <Button variant="default" className="flex-1" onClick={handleConfirm} disabled={confirmOrder.isPending}>
              Confirmar pedido
            </Button>
          )}
          {['DRAFT', 'ORDERED'].includes(order.status) && (
            <Button variant="destructive" className="flex-1" onClick={handleCancel} disabled={cancelOrder.isPending}>
              Cancelar
            </Button>
          )}
          {canReceive && (
            <Button className="flex-1" onClick={handleReceive} disabled={receiveOrder.isPending}>
              {receiveOrder.isPending && <Loader2 className="size-4 animate-spin" />}
              Registrar recebimento
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
