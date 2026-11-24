import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSupplier, listSuppliers, updateSupplier } from "@/lib/api/suppliers";

export function useSuppliers(includeInactive = false) {
  return useQuery({ queryKey: ["suppliers", includeInactive], queryFn: () => listSuppliers(includeInactive) });
}

function useInvalidateSuppliers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["suppliers"] });
}

export function useCreateSupplier() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({ mutationFn: createSupplier, onSuccess: invalidate });
}

export function useUpdateSupplier() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateSupplier>[1] }) =>
      updateSupplier(id, input),
    onSuccess: invalidate,
  });
}
