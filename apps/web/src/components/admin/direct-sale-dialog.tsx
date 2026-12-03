"use client";

import { useState } from "react";
import { Loader2, Package, Plus, Scissors, ShoppingCart, Trash2 } from "lucide-react";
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
import { useServices } from "@/hooks/use-services";
import { useBarbers } from "@/hooks/use-barbers";
import { useProducts } from "@/hooks/use-products";
import { usePaymentMethods } from "@/hooks/use-payment-methods";
import { useCreateDirectSale } from "@/hooks/use-sales";
import { useCouponPreview } from "@/hooks/use-coupon-preview";
import { ApiError } from "@/lib/api-client";

function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

interface CartItem {
  kind: "service" | "product";
  id: string;
  barberId?: string;
  quantity: number;
}

interface PaymentRow {
  paymentMethodId: string;
  amount: string;
}

export function DirectSaleDialog() {
  const [open, setOpen] = useState(false);
  const { data: services } = useServices(false);
  const { data: products } = useProducts();
  const { data: barbers } = useBarbers(false);
  const { data: paymentMethods } = usePaymentMethods();
  const createSale = useCreateDirectSale();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [tip, setTip] = useState("0");
  const [rows, setRows] = useState<PaymentRow[]>([{ paymentMethodId: "", amount: "" }]);

  const serviceMap = new Map(services?.map((s) => [s.id, s]));
  const productMap = new Map(products?.map((p) => [p.id, p]));

  function priceOf(item: CartItem) {
    return item.kind === "service"
      ? Number(serviceMap.get(item.id)?.price ?? 0)
      : Number(productMap.get(item.id)?.salePrice ?? 0);
  }
  function nameOf(item: CartItem) {
    return item.kind === "service" ? serviceMap.get(item.id)?.name : productMap.get(item.id)?.name;
  }

  const subtotal = cart.reduce((sum, item) => sum + priceOf(item) * item.quantity, 0);
  const coupon = useCouponPreview(subtotal);
  const dueTotal = Math.max(subtotal - coupon.discountAmount, 0) + Number(tip || 0);
  const paidTotal = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const remaining = Number((dueTotal - paidTotal).toFixed(2));

  function reset() {
    setCart([]);
    setTip("0");
    setRows([{ paymentMethodId: "", amount: "" }]);
    coupon.reset();
  }

  function addItem(kind: "service" | "product", id: string) {
    setCart((prev) => [...prev, { kind, id, quantity: 1 }]);
  }

  async function handleSubmit() {
    if (cart.length === 0) {
      toast.error("Adicione ao menos um item");
      return;
    }
    if (remaining !== 0) {
      toast.error(`Os pagamentos precisam somar ${money(dueTotal)}`);
      return;
    }
    try {
      await createSale.mutateAsync({
        items: cart.map((c) => ({
          serviceId: c.kind === "service" ? c.id : undefined,
          productId: c.kind === "product" ? c.id : undefined,
          barberId: c.barberId,
          quantity: c.quantity,
        })),
        tip: Number(tip) || 0,
        payments: rows.map((r) => ({ paymentMethodId: r.paymentMethodId, amount: Number(r.amount) })),
        couponCode: coupon.applied?.code,
      });
      toast.success("Venda registrada");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao registrar venda");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <ShoppingCart className="size-4" />
          Nova venda
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova venda (PDV)</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Select onValueChange={(v) => addItem("service", v)} value="">
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Adicionar serviço" />
              </SelectTrigger>
              <SelectContent>
                {services?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} — {money(Number(s.price))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select onValueChange={(v) => addItem("product", v)} value="">
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Adicionar produto" />
              </SelectTrigger>
              <SelectContent>
                {products?.map((p) => (
                  <SelectItem key={p.id} value={p.id} disabled={Number(p.currentStock) <= 0}>
                    {p.name} — {money(Number(p.salePrice))} ({p.currentStock} {p.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            {cart.map((item, index) => (
              <div key={index} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                {item.kind === "service" ? (
                  <Scissors className="size-3.5 shrink-0 text-gold" />
                ) : (
                  <Package className="size-3.5 shrink-0 text-info" />
                )}
                <span className="flex-1">{nameOf(item)}</span>
                {item.kind === "service" && (
                  <Select
                    value={item.barberId}
                    onValueChange={(v) => setCart((prev) => prev.map((c, i) => (i === index ? { ...c, barberId: v } : c)))}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Barbeiro" />
                    </SelectTrigger>
                    <SelectContent>
                      {barbers?.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <span>{money(priceOf(item) * item.quantity)}</span>
                <Button size="icon-sm" variant="destructive" onClick={() => setCart((prev) => prev.filter((_, i) => i !== index))}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-between text-sm font-medium">
            <span>Subtotal</span>
            <span>{money(subtotal)}</span>
          </div>

          <div>
            <Label className="mb-1.5 block">Cupom (opcional)</Label>
            <div className="flex gap-2">
              <Input
                value={coupon.code}
                onChange={(e) => coupon.setCode(e.target.value)}
                placeholder="Código do cupom"
              />
              <Button type="button" variant="outline" onClick={coupon.apply} disabled={!coupon.code}>
                Aplicar
              </Button>
            </div>
            {coupon.applied && (
              <p className="mt-1 text-xs text-success">Desconto de {money(coupon.applied.discountAmount)} aplicado</p>
            )}
            {coupon.error && <p className="mt-1 text-xs text-destructive">{coupon.error}</p>}
          </div>

          <div>
            <Label className="mb-1.5 block">Gorjeta</Label>
            <Input type="number" min={0} step="0.01" value={tip} onChange={(e) => setTip(e.target.value)} />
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
                  onValueChange={(v) => setRows((prev) => prev.map((r, i) => (i === index ? { ...r, paymentMethodId: v } : r)))}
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
                  onFocus={() => {
                    if (rows.length === 1 && !row.amount) {
                      setRows([{ ...row, amount: dueTotal.toFixed(2) }]);
                    }
                  }}
                  onChange={(e) =>
                    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, amount: e.target.value } : r)))
                  }
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRows((prev) => [...prev, { paymentMethodId: "", amount: remaining > 0 ? remaining.toFixed(2) : "" }])}
            >
              <Plus className="size-3.5" />
              Dividir pagamento
            </Button>
          </div>

          <p className={`text-sm ${remaining === 0 ? "text-success" : "text-destructive"}`}>
            {remaining === 0 ? "Pagamento completo" : `Faltam ${money(remaining)}`}
          </p>
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createSale.isPending}>
            {createSale.isPending && <Loader2 className="size-4 animate-spin" />}
            Finalizar venda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
