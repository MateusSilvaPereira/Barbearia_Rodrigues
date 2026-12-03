"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useFinancialSummary } from "@/hooks/use-financial";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function firstDayOfMonth() {
  const d = new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(d.getFullYear(), d.getMonth(), 1),
  );
}

export default function FinanceiroPage() {
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(todayStr());

  const { fromIso, toIso } = useMemo(
    () => ({ fromIso: `${from}T00:00:00Z`, toIso: `${to}T23:59:59Z` }),
    [from, to],
  );

  const { data: summary, isLoading } = useFinancialSummary(fromIso, toIso);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Financeiro</h1>
        <p className="text-sm text-muted-foreground">Resultado gerencial do período.</p>
      </div>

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

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : summary ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Faturamento bruto</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">{money(summary.grossRevenue)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Descontos</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold text-warning">
                -{money(summary.discounts)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Faturamento líquido</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">{money(summary.netRevenue)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Gorjetas</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">{money(summary.tips)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Despesas pagas</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold text-destructive">
                -{money(summary.expensesPaid)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Comissões pagas</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold text-destructive">
                -{money(summary.commissionsPaid)}
              </CardContent>
            </Card>
            <Card className="border-gold/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Resultado operacional</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold text-gold">
                {money(summary.operationalResult)}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Por forma de pagamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {summary.revenueByPaymentMethod.length === 0 && (
                  <p className="text-muted-foreground">Sem vendas no período.</p>
                )}
                {summary.revenueByPaymentMethod.map((m) => (
                  <div key={m.name} className="flex justify-between">
                    <span className="text-muted-foreground">{m.name}</span>
                    <span>{money(m.total)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Faturamento por dia</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {summary.revenueByDay.length === 0 && (
                  <p className="text-muted-foreground">Sem vendas no período.</p>
                )}
                {summary.revenueByDay.map((d) => (
                  <div key={d.date} className="flex justify-between">
                    <span className="text-muted-foreground">
                      {new Date(`${d.date}T12:00:00Z`).toLocaleDateString("pt-BR")}
                    </span>
                    <span>{money(d.total)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <p className="text-xs text-muted-foreground">
            O resultado operacional já desconta as comissões pagas no período. Além disso, há{" "}
            {money(summary.commissionsAccrued)} em comissões acumuladas (pagas + pendentes) geradas
            no período — a parte ainda pendente é um passivo a pagar, visível em Comissões.
          </p>
        </>
      ) : null}
    </div>
  );
}
