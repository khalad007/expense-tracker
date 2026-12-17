import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';

export function useInvalidateLedger() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.budgets.all }),
      client.invalidateQueries({ queryKey: queryKeys.categories.all }),
      client.invalidateQueries({ queryKey: queryKeys.accounts.all }),
      client.invalidateQueries({ queryKey: queryKeys.transactions.all }),
    ]);
}
