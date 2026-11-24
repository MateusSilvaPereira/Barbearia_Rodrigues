import { apiFetch } from "@/lib/api-client";

export interface ServiceCategory {
  id: string;
  name: string;
  position: number;
}

export interface Service {
  id: string;
  categoryId: string | null;
  category: ServiceCategory | null;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  durationMinutes: number;
  bufferMinutes: number;
  active: boolean;
  onlineBooking: boolean;
  commissionPercent: string | null;
  barbers: { barberId: string }[];
}

export interface CreateServiceInput {
  categoryId?: string | null;
  name: string;
  description?: string | null;
  price: number;
  durationMinutes: number;
  bufferMinutes?: number;
  active?: boolean;
  onlineBooking?: boolean;
}

export type UpdateServiceInput = Partial<CreateServiceInput>;

export function listServiceCategories() {
  return apiFetch<ServiceCategory[]>("/service-categories", { auth: false });
}

export function createServiceCategory(input: { name: string; position?: number }) {
  return apiFetch<ServiceCategory>("/service-categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listServices(includeInactive = false) {
  return apiFetch<Service[]>(`/services${includeInactive ? "?includeInactive=true" : ""}`, {
    auth: includeInactive,
  });
}

export function createService(input: CreateServiceInput) {
  return apiFetch<Service>("/services", { method: "POST", body: JSON.stringify(input) });
}

export function updateService(id: string, input: UpdateServiceInput) {
  return apiFetch<Service>(`/services/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export function deleteService(id: string) {
  return apiFetch<void>(`/services/${id}`, { method: "DELETE" });
}
