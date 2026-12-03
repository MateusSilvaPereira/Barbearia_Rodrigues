import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCommissionRule,
  getCommissionsSummary,
  listCommissionPayments,
  listCommissionRules,
  listCommissions,
  payCommissions,
  updateCommissionRule,
} from "@/lib/api/commissions";

export function useCommissionRules(barberId?: string) {
  return useQuery({ queryKey: ["commission-rules", barberId], queryFn: () => listCommissionRules(barberId) });
}

export function useCreateCommissionRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCommissionRule,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["commission-rules"] }),
  });
}

export function useUpdateCommissionRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateCommissionRule>[1] }) =>
      updateCommissionRule(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["commission-rules"] }),
  });
}

export function useCommissions(params: { barberId?: string; status?: string } = {}) {
  return useQuery({
    queryKey: ["commissions", params.barberId, params.status],
    queryFn: () => listCommissions(params),
  });
}

export function useCommissionsSummary(from: string, to: string) {
  return useQuery({ queryKey: ["commissions-summary", from, to], queryFn: () => getCommissionsSummary(from, to) });
}

export function usePayCommissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: payCommissions,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      queryClient.invalidateQueries({ queryKey: ["commissions-summary"] });
      queryClient.invalidateQueries({ queryKey: ["commission-payments"] });
    },
  });
}

export function useCommissionPayments(barberId?: string) {
  return useQuery({ queryKey: ["commission-payments", barberId], queryFn: () => listCommissionPayments(barberId) });
}
