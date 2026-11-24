import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addStockMovement,
  createProduct,
  createProductCategory,
  listProductCategories,
  listProducts,
  listStockMovements,
  updateProduct,
} from "@/lib/api/products";

export function useProductCategories() {
  return useQuery({ queryKey: ["product-categories"], queryFn: listProductCategories });
}

export function useCreateProductCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProductCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["product-categories"] }),
  });
}

export function useProducts(params: { includeInactive?: boolean; lowStock?: boolean; search?: string } = {}) {
  return useQuery({
    queryKey: ["products", params.includeInactive, params.lowStock, params.search],
    queryFn: () => listProducts(params),
  });
}

function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["products"] });
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({ mutationFn: createProduct, onSuccess: invalidate });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof updateProduct>[1] }) =>
      updateProduct(id, input),
    onSuccess: invalidate,
  });
}

export function useStockMovements(productId: string | undefined) {
  return useQuery({
    queryKey: ["stock-movements", productId],
    queryFn: () => listStockMovements(productId as string),
    enabled: !!productId,
  });
}

export function useAddStockMovement() {
  const invalidate = useInvalidateProducts();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, input }: { productId: string; input: Parameters<typeof addStockMovement>[1] }) =>
      addStockMovement(productId, input),
    onSuccess: (_data, vars) => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["stock-movements", vars.productId] });
    },
  });
}
