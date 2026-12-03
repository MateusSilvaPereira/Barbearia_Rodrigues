import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addBarberTimeOff,
  createBarber,
  listBarberTimeOff,
  listBarbers,
  removeBarberTimeOff,
  setBarberSchedule,
  setBarberServices,
  updateBarber,
  type Barber,
  type ScheduleEntryInput,
} from "@/lib/api/barbers";

export function useBarbers(includeInactive = true) {
  return useQuery({
    queryKey: ["barbers", includeInactive],
    queryFn: () => listBarbers(includeInactive),
  });
}

export function useCreateBarber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBarber,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["barbers"] }),
  });
}

export function useUpdateBarber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<Pick<Barber, "name" | "phone" | "bio" | "status">> & {
        commissionDefaultPercent?: number | null;
      };
    }) => updateBarber(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["barbers"] }),
  });
}

export function useSetBarberSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ barberId, entries }: { barberId: string; entries: ScheduleEntryInput[] }) =>
      setBarberSchedule(barberId, entries),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["barbers"] }),
  });
}

export function useSetBarberServices() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ barberId, serviceIds }: { barberId: string; serviceIds: string[] }) =>
      setBarberServices(barberId, serviceIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["barbers"] }),
  });
}

export function useBarberTimeOff(barberId: string | undefined) {
  return useQuery({
    queryKey: ["barber-time-off", barberId],
    queryFn: () => listBarberTimeOff(barberId as string),
    enabled: !!barberId,
  });
}

export function useAddBarberTimeOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      barberId,
      input,
    }: {
      barberId: string;
      input: { startAt: string; endAt: string; type: "VACATION" | "DAY_OFF" | "BLOCK"; reason?: string };
    }) => addBarberTimeOff(barberId, input),
    onSuccess: (_data, vars) =>
      queryClient.invalidateQueries({ queryKey: ["barber-time-off", vars.barberId] }),
  });
}

export function useRemoveBarberTimeOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ barberId, timeOffId }: { barberId: string; timeOffId: string }) =>
      removeBarberTimeOff(barberId, timeOffId),
    onSuccess: (_data, vars) =>
      queryClient.invalidateQueries({ queryKey: ["barber-time-off", vars.barberId] }),
  });
}
