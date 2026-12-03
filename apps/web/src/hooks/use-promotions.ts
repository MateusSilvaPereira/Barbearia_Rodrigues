import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createPromotion, listPromotions, updatePromotion } from "@/lib/api/promotions";

export function usePromotions() {
  return useQuery({ queryKey: ["promotions"], queryFn: listPromotions });
}

export function useCreatePromotion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPromotion,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["promotions"] }),
  });
}

export function useUpdatePromotion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updatePromotion>[1] }) =>
      updatePromotion(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["promotions"] }),
  });
}
