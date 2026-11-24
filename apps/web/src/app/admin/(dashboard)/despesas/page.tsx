"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useCreateExpense,
  useExpenseCategories,
  useExpenses,
  usePayExpense,
} from "@/hooks/use-expenses";
import { usePaymentMethods } from "@/hooks/use-payment-methods";
import { ApiError } from "@/lib/api-client";
import type { Expense } from "@/lib/api/expenses";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function statusBadge(expense: Expense) {
  if (expense.status === "PAID") {
    return (
      <Badge variant="outline" className={STATUS_COLOR.success}>
        Paga
      </Badge>
    );
  }
  if (expense.status === "CANCELLED") {
    return (
      <Badge variant="outline" className={STATUS_COLOR.muted}>
        Cancelada
      </Badge>
    );
  }
  if (expense.isOverdue) {
    return (
      <Badge variant="outline" className={STATUS_COLOR.destructive}>
        Vencida
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className={STATUS_COLOR.warning}>
      Pendente
    </Badge>
  );
}

function NewExpenseDialog() {
  const [open, setOpen] = useState(false);
  const { data: categories } = useExpenseCategories();
  const createExpense = useCreateExpense();

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string>();
  const [dueDate, setDueDate] = useState("");

  async function handleSubmit() {
    if (!description || !amount || !dueDate) {
      toast.error("Preencha descrição, valor e vencimento");
      return;
    }
    try {
      await createExpense.mutateAsync({
        description,
        amount: Number(amount),
        categoryId,
        competenceDate: new Date(dueDate).toISOString(),
        dueDate: new Date(dueDate).toISOString(),
      });
      toast.success("Despesa criada");
      setOpen(false);
      setDescription("");
      setAmount("");
      setDueDate("");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar despesa");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Nova despesa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova despesa</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="mb-1.5 block">Descrição</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Valor</Label>
              <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Vencimento</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block">Categoria</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sem categoria" />
              </SelectTrigger>
              <SelectContent>
                {categories?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={createExpense.isPending}>
            {createExpense.isPending && <Loader2 className="size-4 animate-spin" />}
            Criar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayExpenseDialog({ expense, onOpenChange }: { expense: Expense | null; onOpenChange: (v: boolean) => void }) {
  const { data: paymentMethods } = usePaymentMethods();
  const payExpense = usePayExpense();
  const [paymentMethodId, setPaymentMethodId] = useState<string>();
  const [affectsCashRegister, setAffectsCashRegister] = useState(true);

  async function handlePay() {
    if (!expense) return;
    try {
      await payExpense.mutateAsync({
        id: expense.id,
        input: { paymentMethodId, affectsCashRegister },
      });
      toast.success("Despesa marcada como paga");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao pagar despesa");
    }
  }

  return (
    <Dialog open={!!expense} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pagar: {expense?.description}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Switch checked={affectsCashRegister} onCheckedChange={setAffectsCashRegister} />
            <Label className="!mt-0">Debitar do caixa aberto</Label>
          </div>
          {affectsCashRegister && (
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
          )}
        </div>
        <DialogFooter>
          <Button onClick={handlePay} disabled={payExpense.isPending}>
            Confirmar pagamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DespesasPage() {
  const { data: expenses, isLoading } = useExpenses();
  const [payingExpense, setPayingExpense] = useState<Expense | null>(null);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Despesas</h1>
          <p className="text-sm text-muted-foreground">Contas a pagar da barbearia.</p>
        </div>
        <NewExpenseDialog />
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses?.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.description}</TableCell>
                  <TableCell className="text-muted-foreground">{e.category?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(e.dueDate).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>{money(e.amount)}</TableCell>
                  <TableCell>{statusBadge(e)}</TableCell>
                  <TableCell>
                    {e.status === "PENDING" && (
                      <Button size="sm" variant="outline" onClick={() => setPayingExpense(e)}>
                        Pagar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {expenses?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                    Nenhuma despesa cadastrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <PayExpenseDialog expense={payingExpense} onOpenChange={(v) => !v && setPayingExpense(null)} />
    </div>
  );
}
