import { apiFetch } from "@/lib/api-client";

export interface WaitlistEntry {
  id: string;
  status: "WAITING" | "IN_SERVICE" | "COMPLETED" | "REMOVED";
  arrivedAt: string;
  startedAt: string | null;
  position: number;
  estimatedWaitMinutes: number;
  customer: { id: string; name: string; phone: string };
  service: { id: string; name: string; durationMinutes: number } | null;
  barber: { id: string; name: string } | null;
}

export function listWaitlist() {
  return apiFetch<WaitlistEntry[]>("/waitlist");
}

export function addToWaitlist(input: {
  customerName: string;
  customerPhone: string;
  serviceId?: string;
  barberId?: string;
}) {
  return apiFetch<WaitlistEntry>("/waitlist", { method: "POST", body: JSON.stringify(input) });
}

export function startWaitlistEntry(id: string) {
  return apiFetch<WaitlistEntry>(`/waitlist/${id}/start`, { method: "POST" });
}

export function completeWaitlistEntry(id: string) {
  return apiFetch<WaitlistEntry>(`/waitlist/${id}/complete`, { method: "POST" });
}

export function removeWaitlistEntry(id: string) {
  return apiFetch<void>(`/waitlist/${id}`, { method: "DELETE" });
}
