import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addCashMovement,
  closeCashRegister,
  getCashRegister,
  getCurrentCashRegister,
  listCashRegisters,
  openCashRegister,
} from "@/lib/api/cash";

const KEY = ["cash-register"];

export function useCurrentCashRegister(enabled = true) {
  return useQuery({
    queryKey: [...KEY, "current"],
    queryFn: getCurrentCashRegister,
    refetchInterval: 15_000,
    enabled,
  });
}

export function useCashRegisters() {
  return useQuery({ queryKey: [...KEY, "list"], queryFn: listCashRegisters });
}

export function useCashRegister(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => getCashRegister(id as string),
    enabled: !!id,
  });
}

function useInvalidateCash() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEY });
}

export function useOpenCashRegister() {
  const invalidate = useInvalidateCash();
  return useMutation({ mutationFn: openCashRegister, onSuccess: invalidate });
}

export function useAddCashMovement() {
  const invalidate = useInvalidateCash();
  return useMutation({
    mutationFn: ({
      registerId,
      input,
    }: {
      registerId: string;
      input: { type: "WITHDRAWAL" | "SUPPLY"; amount: number; description?: string };
    }) => addCashMovement(registerId, input),
    onSuccess: invalidate,
  });
}

export function useCloseCashRegister() {
  const invalidate = useInvalidateCash();
  return useMutation({
    mutationFn: ({ registerId, input }: { registerId: string; input: { countedCash: number; notes?: string } }) =>
      closeCashRegister(registerId, input),
    onSuccess: invalidate,
  });
}
