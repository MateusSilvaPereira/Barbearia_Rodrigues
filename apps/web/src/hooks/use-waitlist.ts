import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addToWaitlist,
  completeWaitlistEntry,
  listWaitlist,
  removeWaitlistEntry,
  startWaitlistEntry,
} from "@/lib/api/waitlist";

const KEY = ["waitlist"];

export function useWaitlist() {
  return useQuery({ queryKey: KEY, queryFn: listWaitlist, refetchInterval: 30_000 });
}

function useInvalidateWaitlist() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEY });
}

export function useAddToWaitlist() {
  const invalidate = useInvalidateWaitlist();
  return useMutation({ mutationFn: addToWaitlist, onSuccess: invalidate });
}

export function useStartWaitlistEntry() {
  const invalidate = useInvalidateWaitlist();
  return useMutation({ mutationFn: startWaitlistEntry, onSuccess: invalidate });
}

export function useCompleteWaitlistEntry() {
  const invalidate = useInvalidateWaitlist();
  return useMutation({ mutationFn: completeWaitlistEntry, onSuccess: invalidate });
}

export function useRemoveWaitlistEntry() {
  const invalidate = useInvalidateWaitlist();
  return useMutation({ mutationFn: removeWaitlistEntry, onSuccess: invalidate });
}
