"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePurchaseOrders } from "@/hooks/use-purchase-orders";
import { NewPurchaseOrderDialog } from "@/components/admin/new-purchase-order-dialog";
import { PurchaseOrderDetailSheet } from "@/components/admin/purchase-order-detail-sheet";
import { STATUS_COLOR } from "@/lib/status-colors";
import { PURCHASE_ORDER_STATUS_CLASSES, PURCHASE_ORDER_STATUS_LABELS } from "@/lib/purchase-order-status";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function ComprasPage() {
  const { data: orders, isLoading } = usePurchaseOrders();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Compras</h1>
          <p className="text-sm text-muted-foreground">Pedidos de compra e recebimento de produtos.</p>
        </div>
        <NewPurchaseOrderDialog />
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.map((o) => (
                <TableRow key={o.id} className="cursor-pointer" onClick={() => setSelected(o.id)}>
                  <TableCell className="font-medium">{o.supplier.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {o.items.map((i) => i.product.name).join(", ")}
                  </TableCell>
                  <TableCell>{money(o.totalCost)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={PURCHASE_ORDER_STATUS_CLASSES[o.status] ?? STATUS_COLOR.muted}>
                      {PURCHASE_ORDER_STATUS_LABELS[o.status] ?? o.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {orders?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                    Nenhum pedido de compra ainda.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <PurchaseOrderDetailSheet orderId={selected} onOpenChange={(v) => !v && setSelected(null)} />
    </div>
  );
}
