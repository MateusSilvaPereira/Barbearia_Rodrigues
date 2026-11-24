import { apiFetch } from "@/lib/api-client";

export type AppointmentStatus =
  | "REQUESTED"
  | "CONFIRMED"
  | "AWAITING_CUSTOMER"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface AppointmentStatusHistoryEntry {
  id: string;
  fromStatus: AppointmentStatus | null;
  toStatus: AppointmentStatus;
  reason: string | null;
  createdAt: string;
}

export interface Appointment {
  id: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  notes: string | null;
  cancelReason: string | null;
  source: "ONLINE" | "ADMIN" | "WAITLIST";
  customer: { id: string; name: string; phone: string };
  barber: { id: string; name: string; photoUrl: string | null };
  items: { id: string; priceAtBooking: string; durationAtBooking: number; service: { id: string; name: string } }[];
  statusHistory: AppointmentStatusHistoryEntry[];
}

export interface AvailableSlot {
  startAt: string;
  endAt: string;
  barberIds: string[];
}

export function getAvailability(params: { serviceIds: string[]; date: string; barberId?: string }) {
  const query = new URLSearchParams({ serviceIds: params.serviceIds.join(","), date: params.date });
  if (params.barberId) query.set("barberId", params.barberId);
  return apiFetch<AvailableSlot[]>(`/availability?${query.toString()}`, { auth: false });
}

export interface BookAppointmentInput {
  serviceIds: string[];
  barberId?: string;
  startAt: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  notes?: string;
}

export function bookAppointment(input: BookAppointmentInput) {
  return apiFetch<Appointment>("/appointments/book", {
    method: "POST",
    body: JSON.stringify(input),
    auth: false,
  });
}

export function createAppointmentAsStaff(input: BookAppointmentInput, override = false) {
  return apiFetch<Appointment>(`/appointments${override ? "?override=true" : ""}`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listAppointments(params: { from: string; to: string; barberId?: string }) {
  const query = new URLSearchParams({ from: params.from, to: params.to });
  if (params.barberId) query.set("barberId", params.barberId);
  return apiFetch<Appointment[]>(`/appointments?${query.toString()}`);
}

export function rescheduleAppointment(id: string, startAt: string, barberId?: string) {
  return apiFetch<Appointment>(`/appointments/${id}/reschedule`, {
    method: "PATCH",
    body: JSON.stringify({ startAt, barberId }),
  });
}

export function cancelAppointment(id: string, reason?: string) {
  return apiFetch<Appointment>(`/appointments/${id}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}

export function updateAppointmentStatus(id: string, status: AppointmentStatus, reason?: string) {
  return apiFetch<Appointment>(`/appointments/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, reason }),
  });
}
