import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  consumePackageBalance,
  createPackage,
  listCustomerPackageBalances,
  listPackages,
  sellPackage,
  updatePackage,
} from "@/lib/api/packages";

export function usePackages(active?: boolean) {
  return useQuery({ queryKey: ["packages", active], queryFn: () => listPackages(active) });
}

export function useCreatePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPackage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useUpdatePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updatePackage>[1] }) =>
      updatePackage(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  });
}

export function useSellPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof sellPackage>[1] }) => sellPackage(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["package-balances"] });
      queryClient.invalidateQueries({ queryKey: ["cash-register"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty-account"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });
}

export function useCustomerPackageBalances(customerId: string | undefined) {
  return useQuery({
    queryKey: ["package-balances", customerId],
    queryFn: () => listCustomerPackageBalances(customerId as string),
    enabled: !!customerId,
  });
}

export function useConsumePackageBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: consumePackageBalance,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["package-balances"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}
