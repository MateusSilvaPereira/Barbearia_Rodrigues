import { apiFetch } from "@/lib/api-client";

export interface BusinessSettings {
  id: string;
  name: string;
  logoUrl: string | null;
  description: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  socialLinks: Record<string, string> | null;
  timezone: string;
  currency: string;
  minBookingNoticeMinutes: number;
  maxBookingHorizonDays: number;
  cancellationPolicyText: string | null;
  defaultBufferMinutes: number;
  loyaltyEnabled: boolean;
  loyaltyEarnRate: number;
  loyaltyRedeemRate: number;
  createdAt: string;
  updatedAt: string;
}

export type UpdateBusinessSettingsInput = Partial<
  Omit<BusinessSettings, "id" | "createdAt" | "updatedAt" | "currency">
>;

export function getBusinessSettings() {
  return apiFetch<BusinessSettings>("/business-settings", { auth: false });
}

export function updateBusinessSettings(input: UpdateBusinessSettingsInput) {
  return apiFetch<BusinessSettings>("/business-settings", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}
