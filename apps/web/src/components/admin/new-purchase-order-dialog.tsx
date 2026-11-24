"use client";

import { useState } from "react";
import { Loader2, Plus, ShoppingBag, Trash2 } from "lucide-react";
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
import { useProducts } from "@/hooks/use-products";
import { useSuppliers } from "@/hooks/use-suppliers";
import { useCreatePurchaseOrder } from "@/hooks/use-purchase-orders";
import { ApiError } from "@/lib/api-client";

function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

interface CartItem {
  productId: string;
  quantity: string;
  unitCost: string;
}

export function NewPurchaseOrderDialog() {
  const [open, setOpen] = useState(false);
  const { data: suppliers } = useSuppliers();
  const { data: products } = useProducts({ includeInactive: true });
  const createOrder = useCreatePurchaseOrder();

  const [supplierId, setSupplierId] = useState<string>();
  const [items, setItems] = useState<CartItem[]>([]);
  const [freight, setFreight] = useState("0");
  const [discount, setDiscount] = useState("0");

  const productMap = new Map(products?.map((p) => [p.id, p]));
  const subtotal = items.reduce((sum, i) => sum + (Number(i.unitCost) || 0) * (Number(i.quantity) || 0), 0);
  const total = subtotal + Number(freight || 0) - Number(discount || 0);

  function reset() {
    setSupplierId(undefined);
    setItems([]);
    setFreight("0");
    setDiscount("0");
  }

  function addItem(productId: string) {
    const product = productMap.get(productId);
    setItems((prev) => [...prev, { productId, quantity: "1", unitCost: product?.costPrice ?? "0" }]);
  }

  async function handleSubmit() {
    if (!supplierId || items.length === 0) {
      toast.error("Selecione o fornecedor e ao menos um produto");
      return;
    }
    try {
      await createOrder.mutateAsync({
        supplierId,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          unitCost: Number(i.unitCost),
        })),
        freight: Number(freight) || 0,
        discount: Number(discount) || 0,
      });
      toast.success("Pedido de compra criado");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar pedido");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <ShoppingBag className="size-4" />
          Novo pedido
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo pedido de compra</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Select value={supplierId} onValueChange={setSupplierId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Fornecedor" />
            </SelectTrigger>
            <SelectContent>
              {suppliers?.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select onValueChange={addItem} value="">
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Adicionar produto" />
            </SelectTrigger>
            <SelectContent>
              {products?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="space-y-2">
            {items.map((item, index) => (
              <div key={index} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                <span className="flex-1">{productMap.get(item.productId)?.name}</span>
                <Input
                  type="number"
                  min={0}
                  step="0.001"
                  className="w-20"
                  value={item.quantity}
                  onChange={(e) =>
                    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, quantity: e.target.value } : it)))
                  }
                />
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  className="w-24"
                  value={item.unitCost}
                  onChange={(e) =>
                    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, unitCost: e.target.value } : it)))
                  }
                />
                <Button size="icon-sm" variant="destructive" onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Frete</Label>
              <Input type="number" min={0} step="0.01" value={freight} onChange={(e) => setFreight(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Desconto</Label>
              <Input type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-between text-sm font-semibold">
            <span>Total</span>
            <span>{money(total)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createOrder.isPending}>
            {createOrder.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar pedido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
