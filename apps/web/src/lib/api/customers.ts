import { apiFetch } from "@/lib/api-client";

export interface CustomerStats {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  birthDate: string | null;
  notes?: string | null;
  preferences: string | null;
  favoriteBarberId: string | null;
  status: "ACTIVE" | "INACTIVE";
  lastVisit: string | null;
  nextAppointment: { id: string; startAt: string; barber: { name: string } } | null;
  completedCount: number;
  totalSpent: string;
  averageTicket: string;
}

export interface CustomerDetail extends CustomerStats {
  favoriteBarber: { id: string; name: string } | null;
  appointments: {
    id: string;
    startAt: string;
    status: string;
    barber: { name: string };
    items: { service: { name: string } }[];
  }[];
  loyaltyAccount: { id: string; pointsBalance: number } | null;
  packageBalances: {
    id: string;
    usesRemaining: number;
    expiresAt: string | null;
    package: { name: string };
  }[];
}

export type Segment = "inactive" | "birthday" | "frequent";

export function listCustomers(params: { search?: string; segment?: Segment } = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.segment) query.set("segment", params.segment);
  const qs = query.toString();
  return apiFetch<CustomerStats[]>(`/customers${qs ? `?${qs}` : ""}`);
}

export function getCustomer(id: string) {
  return apiFetch<CustomerDetail>(`/customers/${id}`);
}

export interface UpdateCustomerInput {
  name?: string;
  email?: string | null;
  birthDate?: string | null;
  notes?: string | null;
  preferences?: string | null;
  favoriteBarberId?: string | null;
  status?: "ACTIVE" | "INACTIVE";
}

export function updateCustomer(id: string, input: UpdateCustomerInput) {
  return apiFetch<CustomerDetail>(`/customers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function getMyProfile() {
  return apiFetch<CustomerStats>("/customers/me");
}

export function getMyAppointments() {
  return apiFetch<CustomerDetail["appointments"]>("/customers/me/appointments");
}
