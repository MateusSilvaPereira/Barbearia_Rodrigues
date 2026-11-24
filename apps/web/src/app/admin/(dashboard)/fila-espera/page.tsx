"use client";

import { useState } from "react";
import { Loader2, Play, Check, X, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { STATUS_COLOR } from "@/lib/status-colors";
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
import {
  useAddToWaitlist,
  useCompleteWaitlistEntry,
  useRemoveWaitlistEntry,
  useStartWaitlistEntry,
  useWaitlist,
} from "@/hooks/use-waitlist";
import { useServices } from "@/hooks/use-services";
import { useBarbers } from "@/hooks/use-barbers";
import { ApiError } from "@/lib/api-client";

export default function FilaEsperaPage() {
  const { data: entries, isLoading } = useWaitlist();
  const { data: services } = useServices(false);
  const { data: barbers } = useBarbers(false);
  const addEntry = useAddToWaitlist();
  const start = useStartWaitlistEntry();
  const complete = useCompleteWaitlistEntry();
  const remove = useRemoveWaitlistEntry();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState<string>();
  const [barberId, setBarberId] = useState<string>();

  async function handleAdd() {
    if (!name || !phone) {
      toast.error("Informe nome e telefone");
      return;
    }
    try {
      await addEntry.mutateAsync({ customerName: name, customerPhone: phone, serviceId, barberId });
      toast.success("Cliente adicionado à fila");
      setOpen(false);
      setName("");
      setPhone("");
      setServiceId(undefined);
      setBarberId(undefined);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao adicionar à fila");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Fila de espera</h1>
          <p className="text-sm text-muted-foreground">Clientes aguardando sem agendamento prévio.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Adicionar à fila
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar à fila</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block">Nome</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Telefone</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Serviço (opcional)</Label>
                <Select value={serviceId} onValueChange={setServiceId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Qualquer" />
                  </SelectTrigger>
                  <SelectContent>
                    {services?.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">Barbeiro (opcional)</Label>
                <Select value={barberId} onValueChange={setBarberId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Qualquer disponível" />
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
            </div>
            <DialogFooter>
              <Button onClick={handleAdd} disabled={addEntry.isPending}>
                {addEntry.isPending && <Loader2 className="size-4 animate-spin" />}
                Adicionar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : entries?.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Ninguém na fila no momento.
        </p>
      ) : (
        <div className="space-y-2">
          {entries?.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{entry.customer.name}</span>
                  <Badge variant="outline" className={entry.status === "IN_SERVICE" ? STATUS_COLOR.info : STATUS_COLOR.warning}>
                    {entry.status === "IN_SERVICE" ? "Em atendimento" : `${entry.position}º na fila`}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {entry.service?.name ?? "Qualquer serviço"} · {entry.barber?.name ?? "Qualquer barbeiro"}
                  {entry.status === "WAITING" && ` · espera estimada ${entry.estimatedWaitMinutes} min`}
                </p>
              </div>
              <div className="flex gap-1">
                {entry.status === "WAITING" && (
                  <Button size="icon-sm" variant="ghost" onClick={() => start.mutate(entry.id)}>
                    <Play className="size-3.5" />
                  </Button>
                )}
                {entry.status === "IN_SERVICE" && (
                  <Button size="icon-sm" variant="ghost" onClick={() => complete.mutate(entry.id)}>
                    <Check className="size-3.5" />
                  </Button>
                )}
                <Button size="icon-sm" variant="destructive" onClick={() => remove.mutate(entry.id)}>
                  <X className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
