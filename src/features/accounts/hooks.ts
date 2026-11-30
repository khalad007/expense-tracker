import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as repository from '@/features/accounts/repository';
import { queryKeys } from '@/lib/queryKeys';

export function useAccounts() {
  return useQuery({ queryKey: queryKeys.accounts.all, queryFn: repository.getAll });
}

function useInvalidateAccounts() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all }),
    ]);
}

export function useCreateAccount() {
  return useMutation({ mutationFn: repository.create, onSuccess: useInvalidateAccounts() });
}

export function useUpdateAccount() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: repository.UpdateAccount }) =>
      repository.update(id, changes),
    onSuccess: useInvalidateAccounts(),
  });
}

export function useRemoveAccount() {
  return useMutation({ mutationFn: repository.remove, onSuccess: useInvalidateAccounts() });
}
