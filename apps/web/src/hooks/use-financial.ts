import { useQuery } from "@tanstack/react-query";
import { getFinancialSummary } from "@/lib/api/financial";

export function useFinancialSummary(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ["financial-summary", from, to],
    queryFn: () => getFinancialSummary(from, to),
    enabled,
  });
}
