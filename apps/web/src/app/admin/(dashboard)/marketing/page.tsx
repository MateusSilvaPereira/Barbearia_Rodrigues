"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CustomerSearchPicker } from "@/components/admin/customer-search-picker";
import { useBusinessSettings, useUpdateBusinessSettings } from "@/hooks/use-business-settings";
import { useAdjustLoyalty, useLoyaltyAccount } from "@/hooks/use-loyalty";
import { useServices } from "@/hooks/use-services";
import { usePaymentMethods } from "@/hooks/use-payment-methods";
import {
  useCreatePackage,
  usePackages,
  useSellPackage,
  useUpdatePackage,
} from "@/hooks/use-packages";
import { useCoupons, useCreateCoupon, useUpdateCoupon } from "@/hooks/use-coupons";
import { useCreatePromotion, usePromotions, useUpdatePromotion } from "@/hooks/use-promotions";
import { ApiError } from "@/lib/api-client";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// ─────────────────────────────────────────────────────────────────────────
// Fidelidade
// ─────────────────────────────────────────────────────────────────────────

function FidelidadeSettings() {
  const { data: settings } = useBusinessSettings();
  const update = useUpdateBusinessSettings();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [earnRate, setEarnRate] = useState<string | null>(null);
  const [redeemRate, setRedeemRate] = useState<string | null>(null);

  const currentEnabled = enabled ?? settings?.loyaltyEnabled ?? true;
  const currentEarnRate = earnRate ?? String(settings?.loyaltyEarnRate ?? 1);
  const currentRedeemRate = redeemRate ?? String(settings?.loyaltyRedeemRate ?? 100);

  async function save() {
    try {
      await update.mutateAsync({
        loyaltyEnabled: currentEnabled,
        loyaltyEarnRate: Number(currentEarnRate),
        loyaltyRedeemRate: Number(currentRedeemRate),
      });
      toast.success("Configuração de fidelidade salva");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar");
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between">
        <Label className="!mt-0">Programa de fidelidade ativo</Label>
        <Switch checked={currentEnabled} onCheckedChange={(v) => setEnabled(v)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-1.5 block text-xs">Pontos ganhos por R$1 pago</Label>
          <Input type="number" min={0} value={currentEarnRate} onChange={(e) => setEarnRate(e.target.value)} />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">Pontos para resgatar R$1</Label>
          <Input type="number" min={1} value={currentRedeemRate} onChange={(e) => setRedeemRate(e.target.value)} />
        </div>
      </div>
      <Button size="sm" onClick={save} disabled={update.isPending}>
        {update.isPending && <Loader2 className="size-3.5 animate-spin" />}
        Salvar
      </Button>
    </div>
  );
}

function FidelidadeBusca() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: account } = useLoyaltyAccount(selectedId ?? undefined);
  const adjustLoyalty = useAdjustLoyalty();
  const [points, setPoints] = useState("");

  async function applyAdjust() {
    if (!selectedId || !points) return;
    const value = Number(points);
    if (!value) {
      toast.error("Informe uma quantidade diferente de zero");
      return;
    }
    try {
      await adjustLoyalty.mutateAsync({
        customerId: selectedId,
        input: { points: value, description: value > 0 ? "Ajuste manual (crédito)" : "Ajuste manual (débito)" },
      });
      setPoints("");
      toast.success("Saldo ajustado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao ajustar");
    }
  }

  return (
    <div className="max-w-sm space-y-3">
      <CustomerSearchPicker selectedId={selectedId} onSelect={setSelectedId} />

      {selectedId && account && (
        <div className="space-y-3 rounded-lg border border-gold/40 p-3">
          <div className="flex items-center justify-between text-sm">
            <span>Saldo atual</span>
            <Badge variant="outline" className={STATUS_COLOR.success}>
              {account.pointsBalance} pts
            </Badge>
          </div>
          <div className="flex gap-2">
            <Input type="number" placeholder="Ex.: 50 ou -20" value={points} onChange={(e) => setPoints(e.target.value)} />
            <Button size="sm" onClick={applyAdjust} disabled={adjustLoyalty.isPending}>
              Ajustar
            </Button>
          </div>
          <div className="max-h-48 space-y-1 overflow-y-auto text-xs">
            {account.transactions.map((t) => (
              <div key={t.id} className="flex justify-between text-muted-foreground">
                <span>{t.description ?? t.type}</span>
                <span className={t.points >= 0 ? "text-success" : "text-destructive"}>
                  {t.points >= 0 ? "+" : ""}
                  {t.points}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FidelidadeTab() {
  return (
    <div className="space-y-6">
      <FidelidadeSettings />
      <FidelidadeBusca />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Pacotes
// ─────────────────────────────────────────────────────────────────────────

function NewPackageDialog() {
  const [open, setOpen] = useState(false);
  const { data: services } = useServices(false);
  const createPackage = useCreatePackage();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [validityDays, setValidityDays] = useState("90");
  const [items, setItems] = useState<{ serviceId: string; quantityIncluded: number }[]>([]);

  function reset() {
    setName("");
    setDescription("");
    setPrice("");
    setValidityDays("90");
    setItems([]);
  }

  async function handleSubmit() {
    if (!name || !price || items.length === 0) {
      toast.error("Preencha nome, preço e ao menos um serviço incluso");
      return;
    }
    try {
      await createPackage.mutateAsync({
        name,
        description: description || null,
        price: Number(price),
        validityDays: Number(validityDays),
        items,
      });
      toast.success("Pacote criado");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar pacote");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Novo pacote
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo pacote</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1.5 block">Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Descrição (opcional)</Label>
            <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Preço</Label>
              <Input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Validade (dias)</Label>
              <Input type="number" min={1} value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Serviços inclusos</Label>
            <Select onValueChange={(v) => setItems((prev) => [...prev, { serviceId: v, quantityIncluded: 1 }])} value="">
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Adicionar serviço" />
              </SelectTrigger>
              <SelectContent>
                {services?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {items.map((item, index) => (
              <div key={index} className="flex items-center gap-2 rounded-md border border-border p-2 text-sm">
                <span className="flex-1">{services?.find((s) => s.id === item.serviceId)?.name}</span>
                <Input
                  type="number"
                  min={1}
                  className="w-20"
                  value={item.quantityIncluded}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === index ? { ...it, quantityIncluded: Number(e.target.value) } : it)),
                    )
                  }
                />
                <Button size="icon-sm" variant="destructive" onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createPackage.isPending}>
            {createPackage.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar pacote
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PacotesTab() {
  const { data: packages, isLoading } = usePackages();
  const updatePackage = useUpdatePackage();
  const [sellingId, setSellingId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <NewPackageDialog />
      </div>
      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {packages?.map((pkg) => (
            <div key={pkg.id} className="rounded-lg border border-border p-4">
              <div className="flex items-center justify-between">
                <p className="font-medium">{pkg.name}</p>
                <Switch
                  checked={pkg.active}
                  onCheckedChange={(checked) => updatePackage.mutate({ id: pkg.id, input: { active: checked } })}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {pkg.items.map((i) => `${i.quantityIncluded}x ${i.service.name}`).join(", ")}
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-semibold">{money(pkg.price)}</span>
                <span className="text-xs text-muted-foreground">{pkg.validityDays} dias de validade</span>
              </div>
              <Button size="sm" className="mt-3 w-full" onClick={() => setSellingId(pkg.id)}>
                Vender
              </Button>
            </div>
          ))}
          {packages?.length === 0 && (
            <p className="col-span-full rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Nenhum pacote cadastrado.
            </p>
          )}
        </div>
      )}

      <Dialog open={!!sellingId} onOpenChange={(v) => !v && setSellingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vender pacote: {packages?.find((p) => p.id === sellingId)?.name}</DialogTitle>
          </DialogHeader>
          <SellPackageForm
            pkg={packages?.find((p) => p.id === sellingId) ?? null}
            onSold={() => setSellingId(null)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SellPackageForm({ pkg, onSold }: { pkg: { id: string; price: string } | null; onSold: () => void }) {
  const { data: paymentMethods } = usePaymentMethods();
  const sellPackage = useSellPackage();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [paymentMethodId, setPaymentMethodId] = useState<string>();

  async function handleSell() {
    if (!pkg || !customerId || !paymentMethodId) {
      toast.error("Selecione o cliente e a forma de pagamento");
      return;
    }
    try {
      await sellPackage.mutateAsync({
        id: pkg.id,
        input: { customerId, payments: [{ paymentMethodId, amount: Number(pkg.price) }] },
      });
      toast.success("Pacote vendido");
      onSold();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao vender pacote");
    }
  }

  if (!pkg) return null;

  return (
    <div className="space-y-3">
      <CustomerSearchPicker selectedId={customerId} onSelect={setCustomerId} placeholder="Buscar cliente" />
      <Select value={paymentMethodId} onValueChange={setPaymentMethodId}>
        <SelectTrigger className="w-full">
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
      <div className="flex justify-between text-sm font-semibold">
        <span>Total</span>
        <span>{money(pkg.price)}</span>
      </div>
      <Button className="w-full" onClick={handleSell} disabled={sellPackage.isPending}>
        {sellPackage.isPending && <Loader2 className="size-4 animate-spin" />}
        Confirmar venda
      </Button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Cupons
// ─────────────────────────────────────────────────────────────────────────

function NewCouponDialog() {
  const [open, setOpen] = useState(false);
  const createCoupon = useCreateCoupon();
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [minPurchaseAmount, setMinPurchaseAmount] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");

  function reset() {
    setCode("");
    setDiscountValue("");
    setMaxRedemptions("");
    setMinPurchaseAmount("");
    setValidFrom("");
    setValidTo("");
  }

  async function handleSubmit() {
    if (!code || !discountValue || !validFrom || !validTo) {
      toast.error("Preencha código, valor do desconto e o período de validade");
      return;
    }
    try {
      await createCoupon.mutateAsync({
        code,
        discountType,
        discountValue: Number(discountValue),
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
        minPurchaseAmount: minPurchaseAmount ? Number(minPurchaseAmount) : null,
        validFrom: new Date(validFrom).toISOString(),
        validTo: new Date(validTo).toISOString(),
      });
      toast.success("Cupom criado");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar cupom");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Novo cupom
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo cupom</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1.5 block">Código</Label>
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ex.: BEMVINDO10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Tipo</Label>
              <Select value={discountType} onValueChange={(v) => setDiscountType(v as "PERCENT" | "FIXED")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Percentual</SelectItem>
                  <SelectItem value="FIXED">Valor fixo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">{discountType === "PERCENT" ? "Percentual (%)" : "Valor (R$)"}</Label>
              <Input type="number" min={0} step="0.01" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Limite de usos (opcional)</Label>
              <Input type="number" min={1} value={maxRedemptions} onChange={(e) => setMaxRedemptions(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Compra mínima (opcional)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={minPurchaseAmount}
                onChange={(e) => setMinPurchaseAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Válido de</Label>
              <Input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Válido até</Label>
              <Input type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createCoupon.isPending}>
            {createCoupon.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar cupom
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CuponsTab() {
  const { data: coupons, isLoading } = useCoupons();
  const updateCoupon = useUpdateCoupon();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <NewCouponDialog />
      </div>
      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Desconto</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead>Ativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-medium">{c.code}</TableCell>
                  <TableCell>{c.discountType === "PERCENT" ? `${c.discountValue}%` : money(c.discountValue)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {c.redemptionsCount}
                    {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(c.validFrom).toLocaleDateString("pt-BR")} — {new Date(c.validTo).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={c.active}
                      onCheckedChange={(checked) => updateCoupon.mutate({ id: c.id, input: { active: checked } })}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {coupons?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhum cupom cadastrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Promoções
// ─────────────────────────────────────────────────────────────────────────

function NewPromotionDialog() {
  const [open, setOpen] = useState(false);
  const createPromotion = useCreatePromotion();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  function reset() {
    setName("");
    setDescription("");
    setDiscountValue("");
    setStartDate("");
    setEndDate("");
  }

  async function handleSubmit() {
    if (!name || !discountValue || !startDate || !endDate) {
      toast.error("Preencha nome, desconto e período");
      return;
    }
    try {
      await createPromotion.mutateAsync({
        name,
        description: description || null,
        discountType,
        discountValue: Number(discountValue),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
      });
      toast.success("Promoção criada");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar promoção");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Nova promoção
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova promoção</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1.5 block">Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Novembro Dourado" />
          </div>
          <div>
            <Label className="mb-1.5 block">Descrição (opcional)</Label>
            <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Tipo</Label>
              <Select value={discountType} onValueChange={(v) => setDiscountType(v as "PERCENT" | "FIXED")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Percentual</SelectItem>
                  <SelectItem value="FIXED">Valor fixo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">{discountType === "PERCENT" ? "Percentual (%)" : "Valor (R$)"}</Label>
              <Input type="number" min={0} step="0.01" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Início</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Fim</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createPromotion.isPending}>
            {createPromotion.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar promoção
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PromocoesTab() {
  const { data: promotions, isLoading } = usePromotions();
  const updatePromotion = useUpdatePromotion();

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Promoções são campanhas informativas (ex.: para divulgar no site ou nas redes) — o desconto
        não é aplicado automaticamente nas vendas, diferente dos cupons.
      </p>
      <div className="flex justify-end">
        <NewPromotionDialog />
      </div>
      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Desconto</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ativa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promotions?.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.discountType === "PERCENT" ? `${p.discountValue}%` : money(p.discountValue)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(p.startDate).toLocaleDateString("pt-BR")} — {new Date(p.endDate).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={p.isCurrentlyActive ? STATUS_COLOR.success : STATUS_COLOR.muted}>
                      {p.isCurrentlyActive ? "Em vigor" : "Fora do período"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={p.active}
                      onCheckedChange={(checked) => updatePromotion.mutate({ id: p.id, input: { active: checked } })}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {promotions?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhuma promoção cadastrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export default function MarketingPage() {
  const [tab, setTab] = useState<"fidelidade" | "pacotes" | "cupons" | "promocoes">("fidelidade");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Marketing</h1>
        <p className="text-sm text-muted-foreground">Fidelidade, pacotes, cupons e promoções.</p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="fidelidade">Fidelidade</TabsTrigger>
          <TabsTrigger value="pacotes">Pacotes</TabsTrigger>
          <TabsTrigger value="cupons">Cupons</TabsTrigger>
          <TabsTrigger value="promocoes">Promoções</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "fidelidade" && <FidelidadeTab />}
      {tab === "pacotes" && <PacotesTab />}
      {tab === "cupons" && <CuponsTab />}
      {tab === "promocoes" && <PromocoesTab />}
    </div>
  );
}
