import type { CategoryType, TransactionType } from '@/db/schema';
import type { TransactionDateRange, TransactionFilters } from '@/features/transactions/repository';

export const queryKeys = {
  budgets: {
    all: ['budgets'] as const,
    list: ['budgets', 'list'] as const,
    detail: (id: string) => ['budgets', 'detail', id] as const,
    month: (start: number, end: number) => ['budgets', 'month', start, end] as const,
  },
  accounts: {
    all: ['accounts'] as const,
    totalBalance: ['accounts', 'total-balance'] as const,
  },
  categories: {
    all: ['categories'] as const,
    byType: (type: CategoryType) => ['categories', 'by-type', type] as const,
  },
  transactions: {
    all: ['transactions'] as const,
    stats: (kind: string, from: number, to: number, type?: TransactionType) =>
      ['transactions', 'stats', kind, from, to, type] as const,
    monthSummary: (start: number, end: number) =>
      ['transactions', 'month-summary', start, end] as const,
    topExpenseCategories: (start: number, end: number, limit: number) =>
      ['transactions', 'top-expense-categories', start, end, limit] as const,
    dailyExpenseTotals: (start: number, end: number) =>
      ['transactions', 'daily-expense-totals', start, end] as const,
    recent: (limit: number) => ['transactions', 'recent', limit] as const,
    filtered: (filters: TransactionFilters) => ['transactions', 'list', filters] as const,
    byId: (id: string) => ['transactions', 'detail', id] as const,
    totals: ({ startDate, endDate }: TransactionDateRange = {}) =>
      ['transactions', 'totals', startDate, endDate] as const,
  },
};
