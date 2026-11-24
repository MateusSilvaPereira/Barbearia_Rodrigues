"use client";

import { useState } from "react";
import { Loader2, Package, Plus, Scissors, X } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useAddAttendanceItem,
  useAttendanceDetail,
  useCancelAttendance,
  useCancelAttendanceItem,
  useFinishAttendance,
} from "@/hooks/use-attendance";
import { useServices } from "@/hooks/use-services";
import { useProducts } from "@/hooks/use-products";
import { ApiError } from "@/lib/api-client";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const STATUS_LABELS: Record<string, string> = {
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
};

const STATUS_CLASSES: Record<string, string> = {
  IN_PROGRESS: STATUS_COLOR.info,
  COMPLETED: STATUS_COLOR.success,
  CANCELLED: STATUS_COLOR.destructive,
};

export function AttendanceDetailSheet({
  attendanceId,
  onOpenChange,
}: {
  attendanceId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: attendance } = useAttendanceDetail(attendanceId ?? undefined);
  const { data: services } = useServices(false);
  const { data: products } = useProducts();
  const addItem = useAddAttendanceItem();
  const cancelItem = useCancelAttendanceItem();
  const finish = useFinishAttendance();
  const cancel = useCancelAttendance();

  const [serviceId, setServiceId] = useState<string>();
  const [productId, setProductId] = useState<string>();

  async function handleAddService() {
    if (!attendanceId || !serviceId) return;
    try {
      await addItem.mutateAsync({ attendanceId, input: { serviceId } });
      setServiceId(undefined);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao adicionar serviço");
    }
  }

  async function handleAddProduct() {
    if (!attendanceId || !productId) return;
    try {
      await addItem.mutateAsync({ attendanceId, input: { productId } });
      setProductId(undefined);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao adicionar produto");
    }
  }

  async function handleCancelItem(itemId: string) {
    if (!attendanceId) return;
    try {
      await cancelItem.mutateAsync({ attendanceId, itemId, reason: "Removido pela equipe" });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar item");
    }
  }

  async function handleFinish() {
    if (!attendanceId) return;
    try {
      await finish.mutateAsync(attendanceId);
      toast.success("Atendimento concluído — segue para pagamento no PDV (Fase 4)");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao concluir");
    }
  }

  async function handleCancelAttendance() {
    if (!attendanceId) return;
    try {
      await cancel.mutateAsync({ attendanceId, reason: "Cancelado pela equipe" });
      toast.success("Atendimento cancelado");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar atendimento");
    }
  }

  if (!attendance) return null;

  return (
    <Sheet open={!!attendanceId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{attendance.customer.name}</SheetTitle>
          <SheetDescription>{attendance.barber.name}</SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-6">
          <div className="space-y-2">
            {attendance.items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between rounded-md border border-border p-2 text-sm ${item.cancelledAt ? "opacity-50" : ""}`}
              >
                <div>
                  <p className={item.cancelledAt ? "line-through" : ""}>
                    {item.service?.name ?? item.product?.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.quantity}x {money(item.unitPrice)}
                    {item.cancelledAt && " · cancelado"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{money(item.totalPrice)}</span>
                  {!item.cancelledAt && attendance.status === "IN_PROGRESS" && (
                    <Button size="icon-sm" variant="destructive" onClick={() => handleCancelItem(item.id)}>
                      <X className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {attendance.status === "IN_PROGRESS" && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Select value={serviceId} onValueChange={setServiceId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Adicionar serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    {services?.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        <Scissors className="size-3.5 text-gold" />
                        {s.name} — {money(s.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="icon" variant="outline" onClick={handleAddService} disabled={!serviceId || addItem.isPending}>
                  {addItem.isPending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                </Button>
              </div>
              <div className="flex gap-2">
                <Select value={productId} onValueChange={setProductId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Adicionar produto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((p) => (
                      <SelectItem key={p.id} value={p.id} disabled={Number(p.currentStock) <= 0}>
                        <Package className="size-3.5 text-info" />
                        {p.name} — {money(p.salePrice)} ({p.currentStock} {p.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="icon" variant="outline" onClick={handleAddProduct} disabled={!productId || addItem.isPending}>
                  {addItem.isPending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                </Button>
              </div>
            </div>
          )}

          <Separator />

          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Total</span>
            <span>{money(attendance.totalAmount)}</span>
          </div>

          <Badge variant="outline" className={STATUS_CLASSES[attendance.status] ?? STATUS_COLOR.muted}>
            {STATUS_LABELS[attendance.status] ?? attendance.status}
          </Badge>
        </div>

        {attendance.status === "IN_PROGRESS" && (
          <SheetFooter className="flex-row gap-2">
            <Button variant="destructive" className="flex-1" onClick={handleCancelAttendance} disabled={cancel.isPending}>
              Cancelar
            </Button>
            <Button className="flex-1" onClick={handleFinish} disabled={finish.isPending}>
              {finish.isPending && <Loader2 className="size-4 animate-spin" />}
              Concluir
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
