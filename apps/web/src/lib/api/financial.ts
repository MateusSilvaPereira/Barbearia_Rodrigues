import { apiFetch } from "@/lib/api-client";

export interface FinancialSummary {
  period: { from: string; to: string };
  salesCount: number;
  grossRevenue: string;
  discounts: string;
  netRevenue: string;
  tips: string;
  expensesPaid: string;
  expensesPending: string;
  commissionsAccrued: string;
  commissionsPaid: string;
  operationalResult: string;
  revenueByPaymentMethod: { name: string; total: string }[];
  revenueByDay: { date: string; total: string }[];
}

export function getFinancialSummary(from: string, to: string) {
  return apiFetch<FinancialSummary>(`/financial/summary?from=${from}&to=${to}`);
}
