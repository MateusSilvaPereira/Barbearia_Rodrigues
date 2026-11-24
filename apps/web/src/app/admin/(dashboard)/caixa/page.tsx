"use client";

import { useState } from "react";
import { Loader2, Lock, Plus, Unlock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useAddCashMovement,
  useCloseCashRegister,
  useCurrentCashRegister,
  useOpenCashRegister,
} from "@/hooks/use-cash";
import { ApiError } from "@/lib/api-client";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const MOVEMENT_LABELS: Record<string, string> = {
  OPENING: "Abertura",
  SALE: "Venda",
  EXPENSE: "Despesa",
  WITHDRAWAL: "Sangria",
  SUPPLY: "Suprimento",
  ADJUSTMENT: "Ajuste/Estorno",
};

function OpenRegisterDialog() {
  const openRegister = useOpenCashRegister();
  const [open, setOpen] = useState(false);
  const [openingBalance, setOpeningBalance] = useState("0");

  async function handleOpen() {
    try {
      await openRegister.mutateAsync({ openingBalance: Number(openingBalance) });
      toast.success("Caixa aberto");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao abrir caixa");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Unlock className="size-4" />
          Abrir caixa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Abrir caixa</DialogTitle>
        </DialogHeader>
        <div>
          <Label className="mb-1.5 block">Saldo inicial</Label>
          <Input type="number" min={0} step="0.01" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} />
        </div>
        <DialogFooter>
          <Button onClick={handleOpen} disabled={openRegister.isPending}>
            {openRegister.isPending && <Loader2 className="size-4 animate-spin" />}
            Abrir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MovementDialog({ registerId }: { registerId: string }) {
  const addMovement = useAddCashMovement();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"WITHDRAWAL" | "SUPPLY">("WITHDRAWAL");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit() {
    if (!amount) return;
    try {
      await addMovement.mutateAsync({ registerId, input: { type, amount: Number(amount), description } });
      toast.success(type === "WITHDRAWAL" ? "Sangria registrada" : "Suprimento registrado");
      setOpen(false);
      setAmount("");
      setDescription("");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao registrar movimentação");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" />
          Sangria/Suprimento
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova movimentação</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Select value={type} onValueChange={(v: "WITHDRAWAL" | "SUPPLY") => setType(v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="WITHDRAWAL">Sangria (retirada)</SelectItem>
              <SelectItem value="SUPPLY">Suprimento (entrada)</SelectItem>
            </SelectContent>
          </Select>
          <div>
            <Label className="mb-1.5 block">Valor</Label>
            <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Descrição (opcional)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={addMovement.isPending}>
            Registrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CloseRegisterDialog({ registerId, expected }: { registerId: string; expected: string }) {
  const closeRegister = useCloseCashRegister();
  const [open, setOpen] = useState(false);
  const [countedCash, setCountedCash] = useState("");
  const [notes, setNotes] = useState("");

  async function handleClose() {
    if (!countedCash) return;
    try {
      const result = await closeRegister.mutateAsync({
        registerId,
        input: { countedCash: Number(countedCash), notes },
      });
      const diff = Number(result.difference);
      if (diff === 0) toast.success("Caixa fechado sem diferenças");
      else toast.warning(`Caixa fechado com diferença de ${money(diff)}`);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao fechar caixa");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">
          <Lock className="size-4" />
          Fechar caixa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Fechar caixa</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Valor esperado em dinheiro: {money(expected)}</p>
          <div>
            <Label className="mb-1.5 block">Valor contado</Label>
            <Input type="number" min={0} step="0.01" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Observações (opcional)</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="destructive" onClick={handleClose} disabled={closeRegister.isPending}>
            Confirmar fechamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CaixaPage() {
  const { data: register, isLoading } = useCurrentCashRegister();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Caixa</h1>
          <p className="text-sm text-muted-foreground">Abertura, movimentações e fechamento.</p>
        </div>
        {!isLoading && !register && <OpenRegisterDialog />}
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : !register ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nenhum caixa aberto no momento.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Saldo inicial</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">{money(register.openingBalance)}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Esperado em caixa</CardTitle>
              </CardHeader>
              <CardContent className="text-lg font-semibold">{money(register.expectedCashNow)}</CardContent>
            </Card>
            {register.totalsByMethod.map((t) => (
              <Card key={t.name}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">{t.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-lg font-semibold">{money(t.total)}</CardContent>
              </Card>
            ))}
          </div>

          <div className="flex gap-2">
            <MovementDialog registerId={register.id} />
            <CloseRegisterDialog registerId={register.id} expected={register.expectedCashNow} />
          </div>

          <div>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Movimentações</h2>
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Forma</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {register.movements
                    .slice()
                    .reverse()
                    .map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <Badge variant="outline">{MOVEMENT_LABELS[m.type] ?? m.type}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{m.description ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{m.paymentMethod?.name ?? "—"}</TableCell>
                        <TableCell className="text-right">{money(m.amount)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
