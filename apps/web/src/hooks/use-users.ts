import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createUser, listUsers, type CreateUserInput } from "@/lib/api/users";

const KEY = ["users"];

export function useUsers(enabled = true) {
  return useQuery({ queryKey: KEY, queryFn: listUsers, enabled });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
