import { apiFetch } from "@/lib/api-client";

export interface SalePayment {
  id: string;
  amount: string;
  installments: number;
  status: string;
  paymentMethod: { name: string; type: string };
}

export interface SaleItem {
  id: string;
  quantity: string;
  unitPrice: string;
  totalPrice: string;
  service: { name: string } | null;
  product: { name: string; unit: string } | null;
}

export interface Sale {
  id: string;
  status: "OPEN" | "COMPLETED" | "CANCELLED";
  subtotal: string;
  discount: string;
  tip: string;
  total: string;
  pointsEarned: number;
  pointsRedeemed: number;
  couponId: string | null;
  createdAt: string;
  customer: { id: string; name: string; phone: string } | null;
  barber: { id: string; name: string } | null;
  soldBy: { name: string };
  items: SaleItem[];
  payments: SalePayment[];
}

export interface PaymentInput {
  paymentMethodId: string;
  amount: number;
  installments?: number;
}

export function listSales(params: { from?: string; to?: string } = {}) {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  const qs = query.toString();
  return apiFetch<Sale[]>(`/sales${qs ? `?${qs}` : ""}`);
}

export function getSale(id: string) {
  return apiFetch<Sale>(`/sales/${id}`);
}

export function finalizeAttendanceSale(
  attendanceId: string,
  input: { discount?: number; tip?: number; payments: PaymentInput[]; couponCode?: string; redeemPoints?: number },
) {
  return apiFetch<Sale>(`/sales/from-attendance/${attendanceId}`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface DirectSaleItemInput {
  serviceId?: string;
  productId?: string;
  barberId?: string;
  quantity?: number;
  discount?: number;
}

export function createDirectSale(input: {
  customerId?: string;
  items: DirectSaleItemInput[];
  discount?: number;
  tip?: number;
  payments: PaymentInput[];
  couponCode?: string;
  redeemPoints?: number;
}) {
  return apiFetch<Sale>("/sales", { method: "POST", body: JSON.stringify(input) });
}

export function cancelSale(id: string, reason: string) {
  return apiFetch<Sale>(`/sales/${id}/cancel`, { method: "PATCH", body: JSON.stringify({ reason }) });
}
