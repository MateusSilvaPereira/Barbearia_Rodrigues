import { apiFetch } from "@/lib/api-client";

export interface PaymentMethod {
  id: string;
  name: string;
  type: "CASH" | "PIX" | "DEBIT_CARD" | "CREDIT_CARD" | "OTHER";
  active: boolean;
  position: number;
}

export function listPaymentMethods() {
  return apiFetch<PaymentMethod[]>("/payment-methods");
}
