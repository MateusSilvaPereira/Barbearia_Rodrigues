"use client";

import Link from "next/link";
import { CalendarPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyAppointments, useMyProfile } from "@/hooks/use-customers";
import { useCancelAppointment } from "@/hooks/use-appointments";
import { ApiError } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Solicitado",
  CONFIRMED: "Confirmado",
  AWAITING_CUSTOMER: "Aguardando",
  IN_PROGRESS: "Em atendimento",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

const CANCELLABLE = ["REQUESTED", "CONFIRMED"];

export default function ContaPage() {
  const user = useAuthStore((s) => s.user);
  const { data: profile, isLoading: loadingProfile } = useMyProfile();
  const { data: appointments, isLoading: loadingAppointments } = useMyAppointments();
  const cancelAppointment = useCancelAppointment();

  async function handleCancel(id: string) {
    try {
      await cancelAppointment.mutateAsync({ id, reason: "Cancelado pelo cliente" });
      toast.success("Agendamento cancelado");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Erro ao cancelar");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Olá, {user?.name.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground">Seus agendamentos e histórico.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/agendar">
            <CalendarPlus className="size-4" />
            Agendar
          </Link>
        </Button>
      </div>

      {loadingProfile ? (
        <Skeleton className="h-20 w-full" />
      ) : (
        <Card>
          <CardContent className="grid grid-cols-2 gap-4 py-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Visitas concluídas</p>
              <p className="text-lg font-semibold">{profile?.completedCount ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Próximo horário</p>
              <p className="text-sm font-medium">
                {profile?.nextAppointment
                  ? new Date(profile.nextAppointment.startAt).toLocaleDateString("pt-BR")
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Última visita</p>
              <p className="text-sm font-medium">
                {profile?.lastVisit ? new Date(profile.lastVisit).toLocaleDateString("pt-BR") : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Meus agendamentos</h2>
        {loadingAppointments ? (
          <Skeleton className="h-32 w-full" />
        ) : appointments?.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Você ainda não tem agendamentos.
          </p>
        ) : (
          appointments?.map((appt) => (
            <Card key={appt.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {new Date(appt.startAt).toLocaleString("pt-BR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "America/Sao_Paulo",
                  })}
                </CardTitle>
                <Badge variant={appt.status === "CANCELLED" ? "destructive" : "secondary"}>
                  {STATUS_LABELS[appt.status] ?? appt.status}
                </Badge>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-0 text-sm text-muted-foreground">
                <span>
                  {appt.items.map((i) => i.service.name).join(", ")} · {appt.barber.name}
                </span>
                {CANCELLABLE.includes(appt.status) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCancel(appt.id)}
                    disabled={cancelAppointment.isPending}
                  >
                    {cancelAppointment.isPending && <Loader2 className="size-3.5 animate-spin" />}
                    Cancelar
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
