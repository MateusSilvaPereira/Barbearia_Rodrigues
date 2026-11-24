import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelAppointment,
  createAppointmentAsStaff,
  listAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
  type AppointmentStatus,
} from "@/lib/api/appointments";

export function useAppointments(params: { from: string; to: string; barberId?: string }) {
  return useQuery({
    queryKey: ["appointments", params.from, params.to, params.barberId],
    queryFn: () => listAppointments(params),
  });
}

function useInvalidateAppointments() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["appointments"] });
}

export function useCreateAppointmentAsStaff() {
  const invalidate = useInvalidateAppointments();
  return useMutation({
    mutationFn: (vars: Parameters<typeof createAppointmentAsStaff>[0]) =>
      createAppointmentAsStaff(vars),
    onSuccess: invalidate,
  });
}

export function useRescheduleAppointment() {
  const invalidate = useInvalidateAppointments();
  return useMutation({
    mutationFn: ({ id, startAt, barberId }: { id: string; startAt: string; barberId?: string }) =>
      rescheduleAppointment(id, startAt, barberId),
    onSuccess: invalidate,
  });
}

export function useCancelAppointment() {
  const invalidate = useInvalidateAppointments();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => cancelAppointment(id, reason),
    onSuccess: invalidate,
  });
}

export function useUpdateAppointmentStatus() {
  const invalidate = useInvalidateAppointments();
  return useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: AppointmentStatus; reason?: string }) =>
      updateAppointmentStatus(id, status, reason),
    onSuccess: invalidate,
  });
}
