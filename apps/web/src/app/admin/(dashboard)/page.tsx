"use client";

import { useMemo } from "react";
import Link from "next/link";
import { CalendarDays, CircleDollarSign, Settings, UserCog, User, WalletCards } from "lucide-react";
import { cn } from "cn";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/auth-store";
import { useBusinessSettings } from "@/hooks/use-business-settings";
import { useUsers } from "@/hooks/use-users";
import { useAppointments } from "@/hooks/use-appointments";
import { useFinancialSummary } from "@/hooks/use-financial";
import { useCurrentCashRegister } from "@/hooks/use-cash";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "@/lib/roles";
import { STATUS_COLOR } from "@/lib/status-colors";

function money(value: string | number) {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = !!user?.roles.includes("ADMIN");
  const { data: settings, isLoading: loadingSettings } = useBusinessSettings();
  const { data: users, isLoading: loadingUsers } = useUsers(isAdmin);

  const today = todayStr();
  const { from, to } = useMemo(() => {
    const start = new Date(`${today}T00:00:00-03:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { from: start.toISOString(), to: end.toISOString() };
  }, [today]);

  const { data: appointments, isLoading: loadingAppointments } = useAppointments({ from, to });
  const { data: financial, isLoading: loadingFinancial } = useFinancialSummary(
    `${today}T00:00:00Z`,
    `${today}T23:59:59Z`,
    isAdmin,
  );
  const { data: cashRegister, isLoading: loadingCash } = useCurrentCashRegister(isAdmin);

  const activeAppointments = appointments?.filter((a) => !["CANCELLED", "NO_SHOW"].includes(a.status)) ?? [];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Olá, {user?.name.split(" ")[0]}
        </h1>
        <div className="text-sm text-muted-foreground">
          {loadingSettings ? (
            <Skeleton className="mt-1 h-4 w-48" />
          ) : (
            <p>Painel de gestão — {settings?.name}</p>
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Hoje</p>
        <div className={cn("grid gap-4", isAdmin ? "sm:grid-cols-3" : "sm:grid-cols-1")}>
          <Link href="/admin/agenda">
            <Card className="cursor-pointer transition-all hover:border-gold/30 hover:shadow-md">
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Agendamentos</CardTitle>
                <span className="flex size-9 items-center justify-center rounded-lg bg-info/10">
                  <CalendarDays className="size-4 text-info" />
                </span>
              </CardHeader>
              <CardContent>
                {loadingAppointments ? (
                  <Skeleton className="h-8 w-12" />
                ) : (
                  <p className="text-2xl font-semibold">{activeAppointments.length}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">na agenda de hoje</p>
              </CardContent>
            </Card>
          </Link>

          {isAdmin && (
            <>
              <Link href="/admin/financeiro">
                <Card className="cursor-pointer transition-all hover:border-gold/30 hover:shadow-md">
                  <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Faturamento</CardTitle>
                    <span className="flex size-9 items-center justify-center rounded-lg bg-success/10">
                      <CircleDollarSign className="size-4 text-success" />
                    </span>
                  </CardHeader>
                  <CardContent>
                    {loadingFinancial ? (
                      <Skeleton className="h-8 w-20" />
                    ) : (
                      <p className="text-2xl font-semibold">{money(financial?.netRevenue ?? 0)}</p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">líquido de hoje</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/admin/caixa">
                <Card className="cursor-pointer transition-all hover:border-gold/30 hover:shadow-md">
                  <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Caixa</CardTitle>
                    <span className="flex size-9 items-center justify-center rounded-lg bg-gold/10">
                      <WalletCards className="size-4 text-gold" />
                    </span>
                  </CardHeader>
                  <CardContent>
                    {loadingCash ? (
                      <Skeleton className="h-8 w-20" />
                    ) : cashRegister ? (
                      <>
                        <p className="text-2xl font-semibold">{money(cashRegister.expectedCashNow)}</p>
                        <Badge variant="outline" className={cn("mt-1", STATUS_COLOR.success)}>
                          Aberto
                        </Badge>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl font-semibold text-muted-foreground">—</p>
                        <Badge variant="outline" className={cn("mt-1", STATUS_COLOR.muted)}>
                          Fechado
                        </Badge>
                      </>
                    )}
                  </CardContent>
                </Card>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isAdmin && (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Usuários cadastrados
              </CardTitle>
              <span className="flex size-9 items-center justify-center rounded-lg bg-purple/10">
                <UserCog className="size-4 text-purple" />
              </span>
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className="text-2xl font-semibold">{users?.length ?? 0}</p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Seu perfil</CardTitle>
            <span className="flex size-9 items-center justify-center rounded-lg bg-gold/10">
              <User className="size-4 text-gold" />
            </span>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Avatar className="size-11 ring-2 ring-gold/30">
                <AvatarFallback className="bg-gold/15 text-sm font-semibold text-gold">
                  {user ? initials(user.name) : <User className="size-4" />}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-heading truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user?.roles.map((role) => (
                <span
                  key={role}
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-xs font-medium",
                    ROLE_BADGE_CLASSES[role] ?? "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {ROLE_LABELS[role] ?? role}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Configurações
            </CardTitle>
            <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
              <Settings className="size-4 text-muted-foreground" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Fuso: {settings?.timezone ?? "—"} · Moeda: {settings?.currency ?? "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-dashed">
        <CardHeader className="space-y-0">
          <CardTitle className="text-sm font-medium">Próximas fases do roadmap</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Comissões e fidelização, relatórios e notificações, marketing, avaliações e o pacote de
            PWA/produção ainda não foram implementados — chegam nas próximas fases, conectados a
            dados reais assim que cada módulo existir.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
