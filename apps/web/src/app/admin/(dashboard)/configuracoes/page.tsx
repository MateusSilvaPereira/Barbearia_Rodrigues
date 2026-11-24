"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessSettings, useUpdateBusinessSettings } from "@/hooks/use-business-settings";
import { ApiError } from "@/lib/api-client";

const schema = z.object({
  name: z.string().min(2, "Informe o nome da barbearia"),
  description: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  minBookingNoticeMinutes: z.coerce.number().int().min(0),
  maxBookingHorizonDays: z.coerce.number().int().min(1),
  defaultBufferMinutes: z.coerce.number().int().min(0),
  cancellationPolicyText: z.string().optional(),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

export default function ConfiguracoesPage() {
  const { data: settings, isLoading } = useBusinessSettings();
  const updateSettings = useUpdateBusinessSettings();

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      address: "",
      phone: "",
      whatsapp: "",
      email: "",
      minBookingNoticeMinutes: 60,
      maxBookingHorizonDays: 60,
      defaultBufferMinutes: 0,
      cancellationPolicyText: "",
    },
  });

  useEffect(() => {
    if (!settings) return;
    form.reset({
      name: settings.name,
      description: settings.description ?? "",
      address: settings.address ?? "",
      phone: settings.phone ?? "",
      whatsapp: settings.whatsapp ?? "",
      email: settings.email ?? "",
      minBookingNoticeMinutes: settings.minBookingNoticeMinutes,
      maxBookingHorizonDays: settings.maxBookingHorizonDays,
      defaultBufferMinutes: settings.defaultBufferMinutes,
      cancellationPolicyText: settings.cancellationPolicyText ?? "",
    });
  }, [settings, form]);

  async function onSubmit(values: FormValues) {
    try {
      await updateSettings.mutateAsync({
        ...values,
        email: values.email || null,
        description: values.description || null,
        address: values.address || null,
        phone: values.phone || null,
        whatsapp: values.whatsapp || null,
        cancellationPolicyText: values.cancellationPolicyText || null,
      });
      toast.success("Configurações salvas");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao salvar configurações");
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Configurações da barbearia</h1>
        <p className="text-sm text-muted-foreground">
          Essas informações alimentam o site público e as regras de agendamento.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Identidade</CardTitle>
              <CardDescription>Nome e contato exibidos para os clientes.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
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
                name="description"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Endereço</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="whatsapp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp</FormLabel>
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
                  <FormItem className="sm:col-span-2">
                    <FormLabel>E-mail</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Regras de agendamento</CardTitle>
              <CardDescription>
                Valem para o agendamento público assim que o módulo de agenda for ativado.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="minBookingNoticeMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Antecedência mínima (min)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} value={field.value as number} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="maxBookingHorizonDays"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Horizonte máximo (dias)</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} value={field.value as number} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="defaultBufferMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Intervalo padrão (min)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} value={field.value as number} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cancellationPolicyText"
                render={({ field }) => (
                  <FormItem className="sm:col-span-3">
                    <FormLabel>Política de cancelamento</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Button type="submit" disabled={updateSettings.isPending}>
            {updateSettings.isPending && <Loader2 className="size-4 animate-spin" />}
            Salvar alterações
          </Button>
        </form>
      </Form>
    </div>
  );
}
