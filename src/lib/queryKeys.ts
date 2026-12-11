import type { CategoryType } from '@/db/schema';
import type { TransactionDateRange, TransactionFilters } from '@/features/transactions/repository';

export const queryKeys = {
  accounts: {
    all: ['accounts'] as const,
  },
  categories: {
    all: ['categories'] as const,
    byType: (type: CategoryType) => ['categories', 'by-type', type] as const,
  },
  transactions: {
    all: ['transactions'] as const,
    filtered: (filters: TransactionFilters) => ['transactions', 'list', filters] as const,
    byId: (id: string) => ['transactions', 'detail', id] as const,
    totals: ({ startDate, endDate }: TransactionDateRange = {}) =>
      ['transactions', 'totals', startDate, endDate] as const,
  },
};
