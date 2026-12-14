import { useMutation, useQuery } from '@tanstack/react-query';
import type { TransactionType } from '@/db/schema';
import type { DateRange } from '@/lib/dates';

import * as repository from '@/features/transactions/repository';
import { useInvalidateLedger } from '@/hooks/useInvalidateLedger';
import { queryKeys } from '@/lib/queryKeys';

export function useExpenseByCategory({ dateFrom, dateTo }: DateRange, type: TransactionType) {
  return useQuery({
    queryKey: queryKeys.transactions.stats('category', dateFrom, dateTo, type),
    queryFn: () => repository.getExpenseByCategory(dateFrom, dateTo, type),
  });
}

export function useMonthlyTotals({ dateFrom, dateTo }: DateRange) {
  return useQuery({
    queryKey: queryKeys.transactions.stats('monthly', dateFrom, dateTo),
    queryFn: () => repository.getMonthlyTotals(dateFrom, dateTo),
  });
}

export function useDailyTotals({ dateFrom, dateTo }: DateRange, type: TransactionType) {
  return useQuery({
    queryKey: queryKeys.transactions.stats('daily', dateFrom, dateTo, type),
    queryFn: () => repository.getDailyTotals(dateFrom, dateTo, type),
  });
}

export function useRangeSummary({ dateFrom, dateTo }: DateRange) {
  return useQuery({
    queryKey: queryKeys.transactions.stats('summary', dateFrom, dateTo),
    queryFn: () => repository.getRangeSummary(dateFrom, dateTo),
  });
}

export function useMonthSummary(start: number, end: number) {
  return useQuery({
    queryKey: queryKeys.transactions.monthSummary(start, end),
    queryFn: () => repository.getMonthSummary(start, end),
  });
}

export function useTopExpenseCategories(start: number, end: number, limit = 3) {
  return useQuery({
    queryKey: queryKeys.transactions.topExpenseCategories(start, end, limit),
    queryFn: () => repository.getTopExpenseCategories(start, end, limit),
  });
}

export function useDailyExpenseTotals(start: number, end: number) {
  return useQuery({
    queryKey: queryKeys.transactions.dailyExpenseTotals(start, end),
    queryFn: () => repository.getDailyExpenseTotals(start, end),
  });
}

export function useRecentTransactions(limit = 5) {
  return useQuery({
    queryKey: queryKeys.transactions.recent(limit),
    queryFn: () => repository.getRecent(limit),
  });
}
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

const useInvalidateTransactions = useInvalidateLedger;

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
