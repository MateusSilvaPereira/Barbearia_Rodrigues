import { apiFetch } from "@/lib/api-client";

export type CommissionBasis = "SERVICE" | "PRODUCT" | "FIXED";
export type CommissionStatus = "PENDING" | "PAID" | "CANCELLED";

export interface CommissionRule {
  id: string;
  barberId: string | null;
  serviceId: string | null;
  productId: string | null;
  basis: CommissionBasis;
  percent: string | null;
  fixedAmount: string | null;
  validFrom: string;
  validTo: string | null;
  active: boolean;
  barber: { name: string } | null;
  service: { name: string } | null;
  product: { name: string } | null;
}

export interface Commission {
  id: string;
  barberId: string;
  amount: string;
  basis: CommissionBasis;
  percentApplied: string | null;
  periodReference: string;
  status: CommissionStatus;
  paidAt: string | null;
  createdAt: string;
  barber: { name: string };
  saleItem: {
    service: { name: string } | null;
    product: { name: string } | null;
    sale: { id: string; createdAt: string; customer: { name: string } | null };
  } | null;
}

export interface CommissionPayment {
  id: string;
  barberId: string;
  periodStart: string;
  periodEnd: string;
  totalAmount: string;
  paidAt: string;
  notes: string | null;
  barber: { name: string };
  paidBy: { name: string };
}

export interface CommissionSummaryRow {
  barberId: string;
  barberName: string;
  pendingAmount: string;
  pendingCount: number;
}

export function listCommissionRules(barberId?: string) {
  const qs = barberId ? `?barberId=${barberId}` : "";
  return apiFetch<CommissionRule[]>(`/commission-rules${qs}`);
}

export function createCommissionRule(input: {
  barberId?: string | null;
  serviceId?: string | null;
  productId?: string | null;
  basis: CommissionBasis;
  percent?: number | null;
  fixedAmount?: number | null;
  validTo?: string | null;
}) {
  return apiFetch<CommissionRule>("/commission-rules", { method: "POST", body: JSON.stringify(input) });
}

export function updateCommissionRule(id: string, input: { active?: boolean; percent?: number | null; fixedAmount?: number | null }) {
  return apiFetch<CommissionRule>(`/commission-rules/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function listCommissions(params: { barberId?: string; status?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.barberId) qs.set("barberId", params.barberId);
  if (params.status) qs.set("status", params.status);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<Commission[]>(`/commissions${suffix}`);
}

export function getCommissionsSummary(from: string, to: string) {
  return apiFetch<CommissionSummaryRow[]>(`/commissions/summary?from=${from}&to=${to}`);
}

export function payCommissions(input: { barberId: string; periodStart: string; periodEnd: string; notes?: string }) {
  return apiFetch<CommissionPayment>("/commissions/pay", { method: "POST", body: JSON.stringify(input) });
}

export function listCommissionPayments(barberId?: string) {
  const qs = barberId ? `?barberId=${barberId}` : "";
  return apiFetch<CommissionPayment[]>(`/commission-payments${qs}`);
}
