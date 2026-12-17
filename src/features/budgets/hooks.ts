import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as repo from '@/features/budgets/repository';
import { queryKeys } from '@/lib/queryKeys';
const keys = queryKeys.budgets;
export function useBudgetsWithSpending(start: number, end: number, enabled = true) {
  return useQuery({
    queryKey: keys.month(start, end),
    queryFn: () => repo.getBudgetsWithSpending(start, end),
    enabled,
  });
}
export function useBudgets() {
  return useQuery({ queryKey: keys.list, queryFn: repo.getAll });
}
export function useBudget(id?: string) {
  return useQuery({
    queryKey: keys.detail(id ?? ''),
    queryFn: () => repo.getById(id ?? ''),
    enabled: !!id,
  });
}
function useRefreshBudgets() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: keys.all });
}
export function useCreateBudget() {
  return useMutation({ mutationFn: repo.create, onSuccess: useRefreshBudgets() });
}
export function useUpdateBudget() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Parameters<typeof repo.update>[1] }) =>
      repo.update(id, changes),
    onSuccess: useRefreshBudgets(),
  });
}
export function useDeleteBudget() {
  return useMutation({ mutationFn: repo.remove, onSuccess: useRefreshBudgets() });
}
