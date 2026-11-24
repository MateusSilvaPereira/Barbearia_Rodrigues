"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  FormDescription,
} from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCreateUser, useUsers } from "@/hooks/use-users";
import type { StaffRoleCode } from "@/lib/api/users";
import { ApiError } from "@/lib/api-client";
import { ROLE_BADGE_CLASSES, ROLE_LABELS, STAFF_ROLE_OPTIONS } from "@/lib/roles";
import { STATUS_COLOR } from "@/lib/status-colors";

const schema = z.object({
  name: z.string().min(2, "Informe o nome"),
  email: z.string().email("E-mail inválido"),
  phone: z.string().optional(),
  password: z.string().min(8, "Mínimo de 8 caracteres"),
  roleCodes: z.array(z.string()).min(1, "Selecione ao menos um papel"),
});

type FormValues = z.infer<typeof schema>;

export default function UsuariosPage() {
  const { data: users, isLoading } = useUsers();
  const createUser = useCreateUser();
  const [open, setOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "", roleCodes: [] },
  });

  async function onSubmit(values: FormValues) {
    try {
      await createUser.mutateAsync({
        ...values,
        roleCodes: values.roleCodes as StaffRoleCode[],
      });
      toast.success("Usuário criado");
      form.reset();
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao criar usuário");
    }
  }

  function toggleRole(code: string, checked: boolean) {
    const current = form.getValues("roleCodes");
    form.setValue(
      "roleCodes",
      checked ? [...current, code] : current.filter((c) => c !== code),
      { shouldValidate: true },
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Usuários</h1>
          <p className="text-sm text-muted-foreground">
            Contas da equipe com acesso ao painel administrativo.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" />
              Novo usuário
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo usuário</DialogTitle>
              <DialogDescription>
                Crie uma conta de acesso para um membro da equipe.
              </DialogDescription>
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
                <FormField
                  control={form.control}
                  name="roleCodes"
                  render={() => (
                    <FormItem>
                      <FormLabel>Papéis</FormLabel>
                      <FormDescription>Define o que esse usuário pode acessar.</FormDescription>
                      <div className="flex flex-wrap gap-2">
                        {STAFF_ROLE_OPTIONS.map((role) => {
                          const checked = form.watch("roleCodes").includes(role.code);
                          return (
                            <button
                              type="button"
                              key={role.code}
                              onClick={() => toggleRole(role.code, !checked)}
                              className={
                                checked
                                  ? "rounded-full border border-gold bg-gold/15 px-3 py-1 text-xs font-medium text-foreground"
                                  : "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted"
                              }
                            >
                              {role.label}
                            </button>
                          );
                        })}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createUser.isPending}>
                    {createUser.isPending && <Loader2 className="size-4 animate-spin" />}
                    Criar usuário
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Papéis</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((role) => (
                        <Badge key={role} variant="outline" className={ROLE_BADGE_CLASSES[role] ?? STATUS_COLOR.muted}>
                          {ROLE_LABELS[role] ?? role}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.active ? STATUS_COLOR.success : STATUS_COLOR.muted}>
                      {u.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
