"use client";

import { useState } from "react";
import { Receipt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAttendanceList } from "@/hooks/use-attendance";
import { StartAttendanceDialog } from "@/components/admin/start-attendance-dialog";
import { AttendanceDetailSheet } from "@/components/admin/attendance-detail-sheet";
import { CheckoutDialog } from "@/components/admin/checkout-dialog";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AtendimentosPage() {
  const [tab, setTab] = useState<"IN_PROGRESS" | "COMPLETED">("IN_PROGRESS");
  const { data: attendances, isLoading } = useAttendanceList(tab);
  const [selected, setSelected] = useState<string | null>(null);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);

  const unbilled = tab === "COMPLETED" ? attendances?.filter((a) => !a.sale) : attendances;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Atendimentos</h1>
          <p className="text-sm text-muted-foreground">Comandas de clientes.</p>
        </div>
        <StartAttendanceDialog />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "IN_PROGRESS" | "COMPLETED")}>
        <TabsList>
          <TabsTrigger value="IN_PROGRESS">Em andamento</TabsTrigger>
          <TabsTrigger value="COMPLETED">Aguardando pagamento</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : unbilled?.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {tab === "IN_PROGRESS" ? "Nenhum atendimento em andamento." : "Nenhuma comanda aguardando pagamento."}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {unbilled?.map((a) => (
            <Card key={a.id} className="cursor-pointer" onClick={() => setSelected(a.id)}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{a.customer.name}</CardTitle>
                <Badge>{money(a.totalAmount)}</Badge>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-muted-foreground">
                <p>{a.barber.name}</p>
                <p className="text-xs">
                  {a.items.filter((i) => !i.cancelledAt).map((i) => i.service?.name ?? i.product?.name).join(", ")}
                </p>
                <p className="mt-1 text-xs">
                  {tab === "IN_PROGRESS" ? "Iniciado às" : "Concluído às"}{" "}
                  {new Date(a.startedAt).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "America/Sao_Paulo",
                  })}
                </p>
                {tab === "COMPLETED" && (
                  <Button
                    size="sm"
                    className="mt-2 w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCheckoutId(a.id);
                    }}
                  >
                    <Receipt className="size-3.5" />
                    Faturar
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AttendanceDetailSheet attendanceId={selected} onOpenChange={(v) => !v && setSelected(null)} />
      <CheckoutDialog attendanceId={checkoutId} onOpenChange={(v) => !v && setCheckoutId(null)} />
    </div>
  );
}
