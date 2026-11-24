import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addAttendanceItem,
  cancelAttendance,
  cancelAttendanceItem,
  finishAttendance,
  getAttendance,
  listAttendance,
  startAttendance,
} from "@/lib/api/attendance";

const KEY = ["attendance"];

export function useAttendanceList(status: "IN_PROGRESS" | "COMPLETED" | "CANCELLED" = "IN_PROGRESS") {
  return useQuery({ queryKey: [...KEY, status], queryFn: () => listAttendance(status) });
}

export function useAttendanceDetail(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => getAttendance(id as string),
    enabled: !!id,
    refetchInterval: 10_000,
  });
}

function useInvalidateAttendance() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEY });
}

export function useStartAttendance() {
  const invalidate = useInvalidateAttendance();
  return useMutation({ mutationFn: startAttendance, onSuccess: invalidate });
}

export function useAddAttendanceItem() {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: ({
      attendanceId,
      input,
    }: {
      attendanceId: string;
      input: { serviceId?: string; productId?: string; quantity?: number; discount?: number };
    }) => addAttendanceItem(attendanceId, input),
    onSuccess: invalidate,
  });
}

export function useCancelAttendanceItem() {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: ({ attendanceId, itemId, reason }: { attendanceId: string; itemId: string; reason: string }) =>
      cancelAttendanceItem(attendanceId, itemId, reason),
    onSuccess: invalidate,
  });
}

export function useFinishAttendance() {
  const invalidate = useInvalidateAttendance();
  return useMutation({ mutationFn: finishAttendance, onSuccess: invalidate });
}

export function useCancelAttendance() {
  const invalidate = useInvalidateAttendance();
  return useMutation({
    mutationFn: ({ attendanceId, reason }: { attendanceId: string; reason: string }) =>
      cancelAttendance(attendanceId, reason),
    onSuccess: invalidate,
  });
}
