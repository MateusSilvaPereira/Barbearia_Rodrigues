"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PhoneInput } from "@/components/ui/phone-input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { customerLogin } from "@/lib/api/customer-auth";
import { ApiError } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { useLoadingStore } from "@/stores/loading-store";

const schema = z.object({
  phone: z.string().min(8, "Informe um telefone válido").max(20),
  password: z.string().min(1, "Informe sua senha"),
});
type FormValues = z.infer<typeof schema>;

export default function ContaLoginPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const showLoading = useLoadingStore((s) => s.show);
  const hideLoading = useLoadingStore((s) => s.hide);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { phone: "", password: "" },
  });

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    showLoading("Entrando...");
    try {
      const session = await customerLogin(values.phone, values.password);
      setSession(session);
      toast.success(`Bem-vindo, ${session.user.name.split(" ")[0]}`);
      router.push("/conta");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível entrar.");
    } finally {
      setSubmitting(false);
      hideLoading();
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/logo.jpg"
            alt="Barbearia Rodrigues"
            width={96}
            height={96}
            className="rounded-full border border-gold/30"
            priority
          />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">Minha conta</h1>
            <p className="text-sm text-muted-foreground">Barbearia Rodrigues</p>
          </div>
        </div>

        <Card className="border-border/80">
          <CardHeader className="space-y-1">
            <CardTitle className="text-base">Entrar</CardTitle>
            <CardDescription>Use o telefone informado no seu último agendamento.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone</FormLabel>
                      <FormControl>
                        <PhoneInput {...field} />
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
                      <FormLabel>Senha</FormLabel>
                      <FormControl>
                        <PasswordInput autoComplete="current-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Entrar
                </Button>
              </form>
            </Form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Ainda não tem conta?{" "}
              <Link href="/conta/cadastro" className="font-medium text-foreground hover:underline">
                Criar conta
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
