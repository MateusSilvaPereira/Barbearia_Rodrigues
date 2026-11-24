import { STATUS_COLOR } from "@/lib/status-colors";

export const PURCHASE_ORDER_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Rascunho",
  ORDERED: "Pedido enviado",
  PARTIALLY_RECEIVED: "Recebido parcialmente",
  RECEIVED: "Recebido",
  CANCELLED: "Cancelado",
};

export const PURCHASE_ORDER_STATUS_CLASSES: Record<string, string> = {
  DRAFT: STATUS_COLOR.muted,
  ORDERED: STATUS_COLOR.info,
  PARTIALLY_RECEIVED: STATUS_COLOR.warning,
  RECEIVED: STATUS_COLOR.success,
  CANCELLED: STATUS_COLOR.destructive,
};
