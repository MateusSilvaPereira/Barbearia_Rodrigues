"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCancelSale, useSales } from "@/hooks/use-sales";
import { DirectSaleDialog } from "@/components/admin/direct-sale-dialog";
import { ApiError } from "@/lib/api-client";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const STATUS_LABELS: Record<string, string> = {
  COMPLETED: "Concluída",
  CANCELLED: "Cancelada",
  OPEN: "Em aberto",
};

export default function VendasPage() {
  const { data: sales, isLoading } = useSales();
  const cancelSale = useCancelSale();
  const [cancelId, setCancelId] = useState<string | null>(null);

  async function handleCancel() {
    if (!cancelId) return;
    try {
      await cancelSale.mutateAsync({ id: cancelId, reason: "Cancelada pela equipe" });
      toast.success("Venda cancelada");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar venda");
    } finally {
      setCancelId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Vendas</h1>
          <p className="text-sm text-muted-foreground">PDV e histórico de vendas.</p>
        </div>
        <DirectSaleDialog />
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales?.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(s.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </TableCell>
                  <TableCell>{s.customer?.name ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {s.items.map((i) => i.service?.name ?? i.product?.name).join(", ")}
                  </TableCell>
                  <TableCell className="font-medium">{money(s.total)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        s.status === "CANCELLED"
                          ? STATUS_COLOR.destructive
                          : s.status === "COMPLETED"
                            ? STATUS_COLOR.success
                            : STATUS_COLOR.warning
                      }
                    >
                      {STATUS_LABELS[s.status] ?? s.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {s.status === "COMPLETED" && (
                      <Button size="sm" variant="destructive" onClick={() => setCancelId(s.id)}>
                        Cancelar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {sales?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                    Nenhuma venda registrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={!!cancelId} onOpenChange={(v) => !v && setCancelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar esta venda?</AlertDialogTitle>
            <AlertDialogDescription>
              Os pagamentos serão marcados como estornados. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleCancel}>Cancelar venda</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
