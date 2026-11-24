import { apiFetch } from "@/lib/api-client";

export interface AttendanceItem {
  id: string;
  type: "SERVICE" | "PRODUCT";
  quantity: string;
  unitPrice: string;
  discount: string;
  totalPrice: string;
  cancelledAt: string | null;
  cancelReason: string | null;
  service: { id: string; name: string } | null;
  product: { id: string; name: string; unit: string } | null;
}

export interface AttendanceRecord {
  id: string;
  status: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  startedAt: string;
  finishedAt: string | null;
  notes: string | null;
  totalAmount: string;
  customer: { id: string; name: string; phone: string };
  barber: { id: string; name: string };
  items: AttendanceItem[];
  appointment: { id: string; startAt: string } | null;
  sale: { id: string } | null;
}

export function listAttendance(status: "IN_PROGRESS" | "COMPLETED" | "CANCELLED" = "IN_PROGRESS") {
  return apiFetch<AttendanceRecord[]>(`/attendance?status=${status}`);
}

export function getAttendance(id: string) {
  return apiFetch<AttendanceRecord>(`/attendance/${id}`);
}

export function startAttendance(input: { appointmentId?: string; waitlistEntryId?: string; barberId?: string }) {
  return apiFetch<AttendanceRecord>("/attendance", { method: "POST", body: JSON.stringify(input) });
}

export function addAttendanceItem(
  attendanceId: string,
  input: { serviceId?: string; productId?: string; quantity?: number; discount?: number },
) {
  return apiFetch<AttendanceItem>(`/attendance/${attendanceId}/items`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function cancelAttendanceItem(attendanceId: string, itemId: string, reason: string) {
  return apiFetch<AttendanceItem>(`/attendance/${attendanceId}/items/${itemId}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}

export function finishAttendance(attendanceId: string) {
  return apiFetch<AttendanceRecord>(`/attendance/${attendanceId}/finish`, { method: "POST" });
}

export function cancelAttendance(attendanceId: string, reason: string) {
  return apiFetch<AttendanceRecord>(`/attendance/${attendanceId}/cancel`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });
}
