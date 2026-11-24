import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelExpense,
  createExpense,
  createExpenseCategory,
  listExpenseCategories,
  listExpenses,
  payExpense,
} from "@/lib/api/expenses";

export function useExpenseCategories() {
  return useQuery({ queryKey: ["expense-categories"], queryFn: listExpenseCategories });
}

export function useCreateExpenseCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createExpenseCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["expense-categories"] }),
  });
}

export function useExpenses(status?: string) {
  return useQuery({ queryKey: ["expenses", status], queryFn: () => listExpenses({ status }) });
}

function useInvalidateExpenses() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["expenses"] });
    queryClient.invalidateQueries({ queryKey: ["cash-register"] });
  };
}

export function useCreateExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({ mutationFn: createExpense, onSuccess: invalidate });
}

export function usePayExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { paymentMethodId?: string; affectsCashRegister: boolean } }) =>
      payExpense(id, input),
    onSuccess: invalidate,
  });
}

export function useCancelExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({ mutationFn: cancelExpense, onSuccess: invalidate });
}
