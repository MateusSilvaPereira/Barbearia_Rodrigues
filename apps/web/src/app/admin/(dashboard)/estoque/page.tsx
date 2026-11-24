"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/hooks/use-products";
import { StockMovementSheet } from "@/components/admin/stock-movement-sheet";
import type { Product } from "@/lib/api/products";

export default function EstoquePage() {
  const { data: products, isLoading } = useProducts({ includeInactive: true });
  const [selected, setSelected] = useState<Product | null>(null);

  const lowStock = products?.filter((p) => p.lowStock && p.active) ?? [];
  const healthy = products?.filter((p) => !p.lowStock && p.active) ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Estoque</h1>
          <p className="text-sm text-muted-foreground">Alertas e visão geral do estoque.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/produtos">
            Ver produtos
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <Card className={lowStock.length > 0 ? "border-destructive/40" : undefined}>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <AlertTriangle className={`size-4 ${lowStock.length > 0 ? "text-destructive" : "text-muted-foreground"}`} />
              <CardTitle className="text-sm font-medium">
                Produtos com estoque baixo ({lowStock.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {lowStock.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhum produto abaixo do estoque mínimo.</p>
              )}
              {lowStock.map((p) => (
                <div
                  key={p.id}
                  className="flex cursor-pointer items-center justify-between rounded-md border border-border p-2 text-sm transition-all hover:border-gold/30 hover:bg-muted hover:shadow-sm"
                  onClick={() => setSelected(p)}
                >
                  <span className="font-medium">{p.name}</span>
                  <Badge variant="destructive">
                    {p.currentStock} {p.unit} (mín. {p.minStock})
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Demais produtos ativos ({healthy.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {healthy.map((p) => (
                <div
                  key={p.id}
                  className="flex cursor-pointer items-center justify-between rounded-md border border-border p-2 text-sm transition-all hover:border-gold/30 hover:bg-muted hover:shadow-sm"
                  onClick={() => setSelected(p)}
                >
                  <span>{p.name}</span>
                  <span className="text-muted-foreground">
                    {p.currentStock} {p.unit}
                  </span>
                </div>
              ))}
              {healthy.length === 0 && (
                <p className="text-sm text-muted-foreground">Nenhum produto cadastrado ainda.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <StockMovementSheet product={selected} onOpenChange={(v) => !v && setSelected(null)} />
    </div>
  );
}
