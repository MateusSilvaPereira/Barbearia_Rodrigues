"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
import { useBarbers } from "@/hooks/use-barbers";
import { useServices } from "@/hooks/use-services";
import { useProducts } from "@/hooks/use-products";
import {
  useCommissionPayments,
  useCommissionRules,
  useCommissions,
  useCommissionsSummary,
  useCreateCommissionRule,
  usePayCommissions,
  useUpdateCommissionRule,
} from "@/hooks/use-commissions";
import { ApiError } from "@/lib/api-client";
import { STATUS_COLOR } from "@/lib/status-colors";
import type { CommissionBasis } from "@/lib/api/commissions";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function firstDayOfMonth() {
  const d = new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(d.getFullYear(), d.getMonth(), 1),
  );
}

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

const STATUS_LABELS: Record<string, string> = { PENDING: "Pendente", PAID: "Paga", CANCELLED: "Cancelada" };

function NewRuleDialog() {
  const [open, setOpen] = useState(false);
  const { data: barbers } = useBarbers(false);
  const { data: services } = useServices(false);
  const { data: products } = useProducts();
  const createRule = useCreateCommissionRule();

  const [barberId, setBarberId] = useState<string>();
  const [target, setTarget] = useState<string>(); // "service:<id>" | "product:<id>" | undefined (geral)
  const [basis, setBasis] = useState<CommissionBasis>("SERVICE");
  const [value, setValue] = useState("");

  function reset() {
    setBarberId(undefined);
    setTarget(undefined);
    setBasis("SERVICE");
    setValue("");
  }

  async function handleSubmit() {
    if (!value) {
      toast.error("Informe o valor da comissão");
      return;
    }
    const [kind, id] = target?.split(":") ?? [];
    try {
      await createRule.mutateAsync({
        barberId: barberId ?? null,
        serviceId: kind === "service" ? id : null,
        productId: kind === "product" ? id : null,
        basis,
        percent: basis === "FIXED" ? null : Number(value),
        fixedAmount: basis === "FIXED" ? Number(value) : null,
      });
      toast.success("Regra de comissão criada");
      setOpen(false);
      reset();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar regra");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Nova regra
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova regra de comissão</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1.5 block">Barbeiro (opcional — vazio vale para todos)</Label>
            <Select value={barberId} onValueChange={setBarberId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos os barbeiros" />
              </SelectTrigger>
              <SelectContent>
                {barbers?.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block">Serviço ou produto (opcional — vazio vale para todos)</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Todos os itens" />
              </SelectTrigger>
              <SelectContent>
                {services?.map((s) => (
                  <SelectItem key={s.id} value={`service:${s.id}`}>
                    Serviço: {s.name}
                  </SelectItem>
                ))}
                {products?.map((p) => (
                  <SelectItem key={p.id} value={`product:${p.id}`}>
                    Produto: {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Tipo</Label>
              <Select value={basis} onValueChange={(v) => setBasis(v as CommissionBasis)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SERVICE">% sobre serviço</SelectItem>
                  <SelectItem value="PRODUCT">% sobre produto</SelectItem>
                  <SelectItem value="FIXED">Valor fixo por item</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">{basis === "FIXED" ? "Valor (R$)" : "Percentual (%)"}</Label>
              <Input type="number" min={0} step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createRule.isPending}>
            {createRule.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar regra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RegrasTab() {
  const { data: rules, isLoading } = useCommissionRules();
  const updateRule = useUpdateCommissionRule();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <NewRuleDialog />
      </div>
      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Barbeiro</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Ativa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules?.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.barber?.name ?? "Todos"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {r.service?.name ?? r.product?.name ?? "Todos"}
                  </TableCell>
                  <TableCell>{r.basis === "FIXED" ? "Valor fixo" : r.basis === "SERVICE" ? "% serviço" : "% produto"}</TableCell>
                  <TableCell>{r.basis === "FIXED" ? money(r.fixedAmount ?? 0) : `${r.percent}%`}</TableCell>
                  <TableCell>
                    <Switch
                      checked={r.active}
                      onCheckedChange={(checked) => updateRule.mutate({ id: r.id, input: { active: checked } })}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {rules?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhuma regra cadastrada — os serviços usam a comissão padrão do barbeiro, se houver.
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

function LancamentosTab() {
  const { data: barbers } = useBarbers(false);
  const [barberId, setBarberId] = useState<string>();
  const [status, setStatus] = useState<string>();
  const { data: commissions, isLoading } = useCommissions({ barberId, status });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Select value={barberId} onValueChange={setBarberId}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Todos os barbeiros" />
          </SelectTrigger>
          <SelectContent>
            {barbers?.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Todos os status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PENDING">Pendente</SelectItem>
            <SelectItem value="PAID">Paga</SelectItem>
            <SelectItem value="CANCELLED">Cancelada</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Barbeiro</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {commissions?.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>{c.barber.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {c.saleItem?.service?.name ?? c.saleItem?.product?.name ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium">{money(c.amount)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        c.status === "PAID"
                          ? STATUS_COLOR.success
                          : c.status === "CANCELLED"
                            ? STATUS_COLOR.muted
                            : STATUS_COLOR.warning
                      }
                    >
                      {STATUS_LABELS[c.status] ?? c.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {commissions?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhum lançamento encontrado.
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

function PagamentosTab() {
  const { data: barbers } = useBarbers(false);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(todayStr());
  const fromIso = `${from}T00:00:00Z`;
  const toIso = `${to}T23:59:59Z`;

  const { data: summary, isLoading } = useCommissionsSummary(fromIso, toIso);
  const { data: payments } = useCommissionPayments();
  const payCommissions = usePayCommissions();
  const [payingBarberId, setPayingBarberId] = useState<string | null>(null);

  async function handlePay(barberId: string) {
    setPayingBarberId(barberId);
    try {
      await payCommissions.mutateAsync({ barberId, periodStart: fromIso, periodEnd: toIso });
      toast.success("Comissões pagas");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao pagar comissões");
    } finally {
      setPayingBarberId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-1.5 block text-xs">De</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">Até</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-muted-foreground">Pendente de pagamento no período</p>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Barbeiro</TableHead>
                  <TableHead>Lançamentos</TableHead>
                  <TableHead>Total pendente</TableHead>
                  <TableHead className="w-32" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary?.map((s) => (
                  <TableRow key={s.barberId}>
                    <TableCell>{s.barberName}</TableCell>
                    <TableCell className="text-muted-foreground">{s.pendingCount}</TableCell>
                    <TableCell className="font-medium">{money(s.pendingAmount)}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handlePay(s.barberId)}
                        disabled={payCommissions.isPending && payingBarberId === s.barberId}
                      >
                        {payCommissions.isPending && payingBarberId === s.barberId && (
                          <Loader2 className="size-3.5 animate-spin" />
                        )}
                        Pagar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {summary?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                      Nenhuma comissão pendente no período.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-muted-foreground">Histórico de pagamentos</p>
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Barbeiro</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Pago por</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments?.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-muted-foreground">{new Date(p.paidAt).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>{p.barber.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(p.periodStart).toLocaleDateString("pt-BR")} —{" "}
                    {new Date(p.periodEnd).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell className="font-medium">{money(p.totalAmount)}</TableCell>
                  <TableCell className="text-muted-foreground">{p.paidBy.name}</TableCell>
                </TableRow>
              ))}
              {payments?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Nenhum pagamento registrado ainda.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

export default function ComissoesPage() {
  const [tab, setTab] = useState<"regras" | "lancamentos" | "pagamentos">("regras");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Comissões</h1>
        <p className="text-sm text-muted-foreground">
          Regras de comissão por barbeiro/serviço, lançamentos gerados automaticamente nas vendas e
          pagamentos aos barbeiros.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="regras">Regras</TabsTrigger>
          <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
          <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "regras" && <RegrasTab />}
      {tab === "lancamentos" && <LancamentosTab />}
      {tab === "pagamentos" && <PagamentosTab />}
    </div>
  );
}
