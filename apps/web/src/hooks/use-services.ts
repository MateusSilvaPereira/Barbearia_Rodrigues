import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createService,
  createServiceCategory,
  deleteService,
  listServiceCategories,
  listServices,
  updateService,
  type CreateServiceInput,
  type UpdateServiceInput,
} from "@/lib/api/services";

export function useServiceCategories() {
  return useQuery({ queryKey: ["service-categories"], queryFn: listServiceCategories });
}

export function useCreateServiceCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createServiceCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["service-categories"] }),
  });
}

export function useServices(includeInactive = true) {
  return useQuery({
    queryKey: ["services", includeInactive],
    queryFn: () => listServices(includeInactive),
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateServiceInput) => createService(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateServiceInput }) => updateService(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteService(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });
}
