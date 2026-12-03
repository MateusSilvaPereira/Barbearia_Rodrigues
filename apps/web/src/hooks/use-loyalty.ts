import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adjustLoyalty, getLoyaltyAccount, getMyLoyaltyAccount } from "@/lib/api/loyalty";

export function useLoyaltyAccount(customerId: string | undefined) {
  return useQuery({
    queryKey: ["loyalty-account", customerId],
    queryFn: () => getLoyaltyAccount(customerId as string),
    enabled: !!customerId,
  });
}

export function useMyLoyaltyAccount() {
  return useQuery({ queryKey: ["loyalty-account", "me"], queryFn: getMyLoyaltyAccount });
}

export function useAdjustLoyalty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, input }: { customerId: string; input: { points: number; description: string } }) =>
      adjustLoyalty(customerId, input),
    onSuccess: (_data, vars) =>
      queryClient.invalidateQueries({ queryKey: ["loyalty-account", vars.customerId] }),
  });
}
