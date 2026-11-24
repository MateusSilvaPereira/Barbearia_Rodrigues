import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelPurchaseOrder,
  confirmPurchaseOrder,
  createPurchaseOrder,
  getPurchaseOrder,
  listPurchaseOrders,
  receivePurchaseOrder,
} from "@/lib/api/purchase-orders";

const KEY = ["purchase-orders"];

export function usePurchaseOrders(status?: string) {
  return useQuery({ queryKey: [...KEY, status], queryFn: () => listPurchaseOrders(status) });
}

export function usePurchaseOrder(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => getPurchaseOrder(id as string),
    enabled: !!id,
  });
}

function useInvalidatePurchaseOrders() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: KEY });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };
}

export function useCreatePurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders();
  return useMutation({ mutationFn: createPurchaseOrder, onSuccess: invalidate });
}

export function useConfirmPurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders();
  return useMutation({ mutationFn: confirmPurchaseOrder, onSuccess: invalidate });
}

export function useCancelPurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders();
  return useMutation({ mutationFn: cancelPurchaseOrder, onSuccess: invalidate });
}

export function useReceivePurchaseOrder() {
  const invalidate = useInvalidatePurchaseOrders();
  return useMutation({
    mutationFn: ({ id, items }: { id: string; items: { itemId: string; receivedQuantity: number }[] }) =>
      receivePurchaseOrder(id, items),
    onSuccess: invalidate,
  });
}
