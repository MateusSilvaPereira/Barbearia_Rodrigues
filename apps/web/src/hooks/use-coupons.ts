import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCoupon, listCoupons, updateCoupon } from "@/lib/api/coupons";

export function useCoupons() {
  return useQuery({ queryKey: ["coupons"], queryFn: listCoupons });
}

export function useCreateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCoupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
  });
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateCoupon>[1] }) => updateCoupon(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
  });
}
