import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelSale, createDirectSale, finalizeAttendanceSale, getSale, listSales } from "@/lib/api/sales";

const KEY = ["sales"];

export function useSales(params: { from?: string; to?: string } = {}) {
  return useQuery({ queryKey: [...KEY, params.from, params.to], queryFn: () => listSales(params) });
}

export function useSale(id: string | undefined) {
  return useQuery({ queryKey: [...KEY, id], queryFn: () => getSale(id as string), enabled: !!id });
}

function useInvalidateSales() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: KEY });
    queryClient.invalidateQueries({ queryKey: ["attendance"] });
    queryClient.invalidateQueries({ queryKey: ["cash-register"] });
  };
}

export function useFinalizeAttendanceSale() {
  const invalidate = useInvalidateSales();
  return useMutation({
    mutationFn: ({
      attendanceId,
      input,
    }: {
      attendanceId: string;
      input: Parameters<typeof finalizeAttendanceSale>[1];
    }) => finalizeAttendanceSale(attendanceId, input),
    onSuccess: invalidate,
  });
}

export function useCreateDirectSale() {
  const invalidate = useInvalidateSales();
  return useMutation({ mutationFn: createDirectSale, onSuccess: invalidate });
}

export function useCancelSale() {
  const invalidate = useInvalidateSales();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => cancelSale(id, reason),
    onSuccess: invalidate,
  });
}
