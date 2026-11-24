import { STATUS_COLOR } from "@/lib/status-colors";

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Solicitado",
  CONFIRMED: "Confirmado",
  AWAITING_CUSTOMER: "Aguardando cliente",
  IN_PROGRESS: "Em atendimento",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  NO_SHOW: "Não compareceu",
};

export const APPOINTMENT_STATUS_CLASSES: Record<string, string> = {
  REQUESTED: STATUS_COLOR.muted,
  CONFIRMED: STATUS_COLOR.info,
  AWAITING_CUSTOMER: STATUS_COLOR.warning,
  IN_PROGRESS: STATUS_COLOR.purple,
  COMPLETED: STATUS_COLOR.success,
  CANCELLED: STATUS_COLOR.destructive,
  NO_SHOW: STATUS_COLOR.destructive,
};
