import { apiFetch } from "@/lib/api-client";

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: string;
  maxRedemptions: number | null;
  redemptionsCount: number;
  minPurchaseAmount: string | null;
  validFrom: string;
  validTo: string;
  active: boolean;
}

export function listCoupons() {
  return apiFetch<Coupon[]>("/coupons");
}

export function createCoupon(input: {
  code: string;
  description?: string | null;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  maxRedemptions?: number | null;
  minPurchaseAmount?: number | null;
  validFrom: string;
  validTo: string;
}) {
  return apiFetch<Coupon>("/coupons", { method: "POST", body: JSON.stringify(input) });
}

export function updateCoupon(id: string, input: Partial<{ active: boolean; description: string | null; validTo: string }>) {
  return apiFetch<Coupon>(`/coupons/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function previewCoupon(code: string, subtotal: number) {
  return apiFetch<{ coupon: Coupon; discountAmount: string }>(
    `/coupons/${encodeURIComponent(code)}/preview?subtotal=${subtotal}`,
  );
}
