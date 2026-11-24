import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCustomer,
  getMyAppointments,
  getMyProfile,
  listCustomers,
  updateCustomer,
  type Segment,
  type UpdateCustomerInput,
} from "@/lib/api/customers";

export function useCustomers(params: { search?: string; segment?: Segment } = {}) {
  return useQuery({
    queryKey: ["customers", params.search, params.segment],
    queryFn: () => listCustomers(params),
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: ["customers", id],
    queryFn: () => getCustomer(id as string),
    enabled: !!id,
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCustomerInput }) => updateCustomer(id, input),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customers", vars.id] });
    },
  });
}

export function useMyProfile(enabled = true) {
  return useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile, enabled });
}

export function useMyAppointments() {
  return useQuery({ queryKey: ["my-appointments"], queryFn: getMyAppointments });
}
