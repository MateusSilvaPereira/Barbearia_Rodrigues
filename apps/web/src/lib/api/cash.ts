import { apiFetch } from "@/lib/api-client";

export interface CashMovement {
  id: string;
  type: "SALE" | "EXPENSE" | "WITHDRAWAL" | "SUPPLY" | "ADJUSTMENT" | "OPENING";
  amount: string;
  description: string | null;
  createdAt: string;
  paymentMethod: { name: string; type: string } | null;
}

export interface CashRegister {
  id: string;
  status: "OPEN" | "CLOSED";
  openingBalance: string;
  openedAt: string;
  closedAt: string | null;
  expectedCash: string | null;
  countedCash: string | null;
  difference: string | null;
  notes: string | null;
  openedBy: { name: string };
  closedBy: { name: string } | null;
  movements: CashMovement[];
  expectedCashNow: string;
  totalsByMethod: { name: string; total: string }[];
}

export function getCurrentCashRegister() {
  return apiFetch<CashRegister | null>("/cash-registers/current");
}

export function listCashRegisters() {
  return apiFetch<CashRegister[]>("/cash-registers");
}

export function getCashRegister(id: string) {
  return apiFetch<CashRegister>(`/cash-registers/${id}`);
}

export function openCashRegister(input: { openingBalance: number; notes?: string }) {
  return apiFetch<CashRegister>("/cash-registers", { method: "POST", body: JSON.stringify(input) });
}

export function addCashMovement(
  registerId: string,
  input: { type: "WITHDRAWAL" | "SUPPLY"; amount: number; description?: string },
) {
  return apiFetch<CashRegister>(`/cash-registers/${registerId}/movements`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function closeCashRegister(registerId: string, input: { countedCash: number; notes?: string }) {
  return apiFetch<CashRegister>(`/cash-registers/${registerId}/close`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
