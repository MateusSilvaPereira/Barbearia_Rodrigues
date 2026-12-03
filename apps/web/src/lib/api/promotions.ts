import { apiFetch } from "@/lib/api-client";

export interface Promotion {
  id: string;
  name: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: string;
  startDate: string;
  endDate: string;
  active: boolean;
  isCurrentlyActive: boolean;
}

export function listPromotions() {
  return apiFetch<Promotion[]>("/promotions");
}

export function createPromotion(input: {
  name: string;
  description?: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  startDate: string;
  endDate: string;
}) {
  return apiFetch<Promotion>("/promotions", { method: "POST", body: JSON.stringify(input) });
}

export function updatePromotion(id: string, input: Partial<{ active: boolean; description: string | null }>) {
  return apiFetch<Promotion>(`/promotions/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}
