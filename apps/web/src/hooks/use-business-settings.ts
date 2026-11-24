import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getBusinessSettings,
  updateBusinessSettings,
  type UpdateBusinessSettingsInput,
} from "@/lib/api/business-settings";

const KEY = ["business-settings"];

export function useBusinessSettings() {
  return useQuery({ queryKey: KEY, queryFn: getBusinessSettings });
}

export function useUpdateBusinessSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateBusinessSettingsInput) => updateBusinessSettings(input),
    onSuccess: (data) => queryClient.setQueryData(KEY, data),
  });
}
