import { apiFetch } from "@/lib/api-client";

export interface LoyaltyTransaction {
  id: string;
  type: "EARN" | "REDEEM" | "ADJUST" | "EXPIRE";
  points: number;
  saleId: string | null;
  description: string | null;
  createdAt: string;
}

export interface LoyaltyAccount {
  id: string;
  customerId: string;
  pointsBalance: number;
  transactions: LoyaltyTransaction[];
}

export function getLoyaltyAccount(customerId: string) {
  return apiFetch<LoyaltyAccount>(`/loyalty/accounts/${customerId}`);
}

export function getMyLoyaltyAccount() {
  return apiFetch<LoyaltyAccount>("/loyalty/me");
}

export function adjustLoyalty(customerId: string, input: { points: number; description: string }) {
  return apiFetch<LoyaltyAccount>(`/loyalty/accounts/${customerId}/adjust`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
