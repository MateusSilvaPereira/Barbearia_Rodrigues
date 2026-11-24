"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useBarbers, useCreateBarber } from "@/hooks/use-barbers";
import { ApiError } from "@/lib/api-client";
import type { Barber } from "@/lib/api/barbers";
import { BarberDetailSheet } from "@/components/admin/barber-detail-sheet";

const schema = z.object({
  name: z.string().min(2, "Informe o nome"),
  email: z.string().email("E-mail inválido"),
  phone: z.string().optional(),
  password: z.string().min(8, "Mínimo de 8 caracteres"),
});
type FormValues = z.infer<typeof schema>;

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export default function BarbeirosPage() {
  const { data: barbers, isLoading } = useBarbers();
  const createBarber = useCreateBarber();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Barber | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
    try {
      await createBarber.mutateAsync({ ...values, specialties: [] });
      toast.success("Barbeiro cadastrado");
      form.reset();
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cadastrar barbeiro");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Barbeiros</h1>
          <p className="text-sm text-muted-foreground">
            Equipe, jornada de trabalho e serviços que cada profissional realiza.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Novo barbeiro
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo barbeiro</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone (opcional)</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Senha provisória</FormLabel>
                      <FormControl>
                        <PasswordInput {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createBarber.isPending}>
                    {createBarber.isPending && <Loader2 className="size-4 animate-spin" />}
                    Cadastrar
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {barbers?.map((barber) => (
            <Card key={barber.id} className="cursor-pointer" onClick={() => setSelected(barber)}>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <Avatar className="size-10">
                  <AvatarFallback className="bg-gold/15 text-gold">
                    {initials(barber.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{barber.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{barber.user.email}</p>
                </div>
                <Button size="icon-sm" variant="info">
                  <Settings2 className="size-4" />
                </Button>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                <Badge
                  variant="outline"
                  className={
                    barber.status === "ACTIVE"
                      ? STATUS_COLOR.success
                      : barber.status === "VACATION"
                        ? STATUS_COLOR.warning
                        : STATUS_COLOR.muted
                  }
                >
                  {barber.status === "ACTIVE" ? "Ativo" : barber.status === "VACATION" ? "Férias" : "Inativo"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {barber.schedules.length} dia(s) na jornada · {barber.services.length} serviço(s)
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <BarberDetailSheet barber={selected} onOpenChange={(v) => !v && setSelected(null)} />
    </div>
  );
}
