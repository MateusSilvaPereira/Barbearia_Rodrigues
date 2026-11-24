"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAddStockMovement, useStockMovements } from "@/hooks/use-products";
import { ApiError } from "@/lib/api-client";
import type { Product } from "@/lib/api/products";

const TYPE_LABELS: Record<string, string> = {
  IN: "Entrada",
  OUT: "Saída",
  SALE: "Venda",
  INTERNAL_USE: "Uso interno",
  LOSS: "Perda",
  DAMAGE: "Avaria",
  RETURN: "Devolução",
  ADJUSTMENT: "Ajuste de inventário",
};

const MOVEMENT_TYPES = ["IN", "OUT", "INTERNAL_USE", "LOSS", "DAMAGE", "RETURN", "ADJUSTMENT"] as const;

export function StockMovementSheet({
  product,
  onOpenChange,
}: {
  product: Product | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: movements } = useStockMovements(product?.id);
  const addMovement = useAddStockMovement();

  const [type, setType] = useState<(typeof MOVEMENT_TYPES)[number]>("IN");
  const [quantity, setQuantity] = useState("");
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [reason, setReason] = useState("");

  async function handleSubmit() {
    if (!product || !quantity) return;
    try {
      await addMovement.mutateAsync({
        productId: product.id,
        input: {
          type,
          quantity: Number(quantity),
          direction: type === "ADJUSTMENT" ? direction : undefined,
          reason: reason || undefined,
        },
      });
      toast.success("Movimentação registrada");
      setQuantity("");
      setReason("");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao registrar movimentação");
    }
  }

  return (
    <Sheet open={!!product} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{product?.name}</SheetTitle>
          <SheetDescription>
            Estoque atual: {product?.currentStock} {product?.unit}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 pb-6">
          <div className="space-y-2 rounded-lg border border-border p-3">
            <div className="grid grid-cols-2 gap-2">
              <Select value={type} onValueChange={(v: (typeof MOVEMENT_TYPES)[number]) => setType(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOVEMENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                min={0}
                step="0.001"
                placeholder="Quantidade"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            {type === "ADJUSTMENT" && (
              <Select value={direction} onValueChange={(v: "IN" | "OUT") => setDirection(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN">Entrada (encontrou a mais)</SelectItem>
                  <SelectItem value="OUT">Saída (encontrou a menos)</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Input placeholder="Motivo (opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button size="sm" onClick={handleSubmit} disabled={addMovement.isPending || !quantity}>
              {addMovement.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              Registrar movimentação
            </Button>
          </div>

          <Separator />

          <div className="space-y-2">
            <p className="text-sm font-semibold text-muted-foreground">Histórico</p>
            {movements?.length === 0 && <p className="text-sm text-muted-foreground">Sem movimentações.</p>}
            {movements?.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-md border border-border p-2 text-sm">
                <div>
                  <Badge variant="outline" className="mb-1">
                    {TYPE_LABELS[m.type] ?? m.type}
                  </Badge>
                  <p className="text-xs text-muted-foreground">
                    {m.reason ?? "—"} · {new Date(m.createdAt).toLocaleString("pt-BR")}
                    {m.user && ` · ${m.user.name}`}
                  </p>
                </div>
                <span className="font-medium">{m.quantity}</span>
              </div>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
