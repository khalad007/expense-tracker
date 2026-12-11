import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as repository from '@/features/transactions/repository';
import { queryKeys } from '@/lib/queryKeys';

export function useTransactions(filters: repository.TransactionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.transactions.filtered(filters),
    queryFn: () => repository.getFiltered(filters),
  });
}

export function useTransaction(id?: string) {
  return useQuery({
    queryKey: queryKeys.transactions.byId(id ?? ''),
    queryFn: () => (id ? repository.getById(id) : null),
    enabled: Boolean(id),
  });
}

export function useTransactionTotals(range?: repository.TransactionDateRange) {
  return useQuery({
    queryKey: queryKeys.transactions.totals(range),
    queryFn: () => repository.getTotalsByType(range),
  });
}

function useInvalidateTransactions() {
  const queryClient = useQueryClient();

  return () => queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
}

export function useCreateTransaction() {
  return useMutation({ mutationFn: repository.create, onSuccess: useInvalidateTransactions() });
}

export function useUpdateTransaction() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: repository.UpdateTransaction }) =>
      repository.update(id, changes),
    onSuccess: useInvalidateTransactions(),
  });
}

export function useDeleteTransaction() {
  return useMutation({ mutationFn: repository.remove, onSuccess: useInvalidateTransactions() });
}

export const useRemoveTransaction = useDeleteTransaction;
