import { apiFetch } from "@/lib/api-client";

export interface BarberSchedule {
  id: string;
  barberId: string;
  weekday: number;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

export interface BarberTimeOff {
  id: string;
  barberId: string;
  startAt: string;
  endAt: string;
  type: "VACATION" | "DAY_OFF" | "BLOCK";
  reason: string | null;
}

export interface Barber {
  id: string;
  userId: string;
  name: string;
  photoUrl: string | null;
  phone: string | null;
  bio: string | null;
  specialties: string[];
  hiredAt: string | null;
  status: "ACTIVE" | "INACTIVE" | "VACATION";
  commissionDefaultPercent: string | null;
  user: { email: string; active: boolean; lastLoginAt: string | null };
  schedules: BarberSchedule[];
  services: { serviceId: string }[];
}

export interface CreateBarberInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  bio?: string;
  specialties?: string[];
}

export function listBarbers(includeInactive = false) {
  return apiFetch<Barber[]>(`/barbers${includeInactive ? "?includeInactive=true" : ""}`, {
    auth: includeInactive,
  });
}

export function createBarber(input: CreateBarberInput) {
  return apiFetch<Barber>("/barbers", { method: "POST", body: JSON.stringify(input) });
}

export function updateBarber(
  id: string,
  input: Partial<{
    name: string;
    phone: string | null;
    bio: string | null;
    status: Barber["status"];
    commissionDefaultPercent: number | null;
  }>,
) {
  return apiFetch<Barber>(`/barbers/${id}`, { method: "PATCH", body: JSON.stringify(input) });
}

export type ScheduleEntryInput = Omit<BarberSchedule, "id" | "barberId">;

export function setBarberSchedule(barberId: string, entries: ScheduleEntryInput[]) {
  return apiFetch<BarberSchedule[]>(`/barbers/${barberId}/schedule`, {
    method: "PUT",
    body: JSON.stringify(entries),
  });
}

export function listBarberTimeOff(barberId: string) {
  return apiFetch<BarberTimeOff[]>(`/barbers/${barberId}/time-off`);
}

export function addBarberTimeOff(
  barberId: string,
  input: { startAt: string; endAt: string; type: BarberTimeOff["type"]; reason?: string },
) {
  return apiFetch<BarberTimeOff>(`/barbers/${barberId}/time-off`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function removeBarberTimeOff(barberId: string, timeOffId: string) {
  return apiFetch<void>(`/barbers/${barberId}/time-off/${timeOffId}`, { method: "DELETE" });
}

export function setBarberServices(barberId: string, serviceIds: string[]) {
  return apiFetch<Barber>(`/barbers/${barberId}/services`, {
    method: "PUT",
    body: JSON.stringify({ serviceIds }),
  });
}
