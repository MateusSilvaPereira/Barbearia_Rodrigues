import { apiFetch } from "@/lib/api-client";

export interface Supplier {
  id: string;
  name: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  contactName: string | null;
  notes: string | null;
  active: boolean;
}

export interface CreateSupplierInput {
  name: string;
  document?: string;
  phone?: string;
  email?: string;
  address?: string;
  contactName?: string;
  notes?: string;
}

export function listSuppliers(includeInactive = false) {
  return apiFetch<Supplier[]>(`/suppliers${includeInactive ? "?includeInactive=true" : ""}`);
}

export function createSupplier(input: CreateSupplierInput) {
  return apiFetch<Supplier>("/suppliers", { method: "POST", body: JSON.stringify(input) });
}

export function updateSupplier(id: string, input: Partial<CreateSupplierInput> & { active?: boolean }) {
  return apiFetch<Supplier>(`/suppliers/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}
