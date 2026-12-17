import { hydrateSettings } from '@/store/settingsStore';
import { skipToken, useMutation, useQuery } from '@tanstack/react-query';

import * as repository from '@/features/accounts/repository';
import { useInvalidateLedger } from '@/hooks/useInvalidateLedger';
import { queryKeys } from '@/lib/queryKeys';

export function useTotalBalance() {
  return useQuery({
    queryKey: queryKeys.accounts.totalBalance,
    queryFn: repository.getTotalBalance,
  });
}

export function useAccounts() {
  return useQuery({ queryKey: queryKeys.accounts.all, queryFn: repository.getAll });
}

export function useAccountsWithBalance() {
  return useQuery({
    queryKey: [...queryKeys.accounts.all, 'summary'],
    queryFn: repository.getAllWithBalance,
  });
}

export function useAccount(id?: string) {
  return useQuery({
    queryKey: [...queryKeys.accounts.all, 'detail', id],
    queryFn: id ? () => repository.getById(id) : skipToken,
  });
}

export function useCreateAccount() {
  return useMutation({ mutationFn: repository.create, onSuccess: useInvalidateLedger() });
}

export function useUpdateAccount() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: repository.UpdateAccount }) =>
      repository.update(id, changes),
    onSuccess: useInvalidateLedger(),
  });
}

function useAccountRemoved() {
  const invalidate = useInvalidateLedger();
  return () => Promise.all([hydrateSettings(), invalidate()]);
}
export function useDeleteAccount() {
  return useMutation({ mutationFn: repository.remove, onSuccess: useAccountRemoved() });
}

export function useReassignAndDeleteAccount() {
  return useMutation({
    mutationFn: ({ id, targetId }: { id: string; targetId: string }) =>
      repository.reassignAndRemove(id, targetId),
    onSuccess: useAccountRemoved(),
  });
}

export const useRemoveAccount = useDeleteAccount;
