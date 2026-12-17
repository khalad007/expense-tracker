import { Text } from '@/components/ui';
import type { Transaction } from '@/db/schema';
import { useBudgetsWithSpending } from '@/features/budgets/hooks';
import { projectedProgress } from '@/features/budgets/progress';
import { startOfMonth, endOfMonth } from '@/lib/dates';
import { amountSchema } from '@/lib/amountSchema';
import { formatMoney } from '@/lib/money';

const positiveAmount = amountSchema(true);
type Props = {
  amount: string;
  categoryId: string;
  currency: string;
  date: Date;
  old?: Transaction;
  oldCurrency?: string;
};
export function BudgetHint({ amount, categoryId, currency, date, old, oldCurrency }: Props) {
  const parsed = positiveAmount.safeParse(amount);
  const start = startOfMonth(date).getTime(),
    end = endOfMonth(date).getTime();
  const { data } = useBudgetsWithSpending(start, end, parsed.success && Number.isFinite(start));
  if (!parsed.success) return null;
  return (
    <>
      {data?.map((row) => {
        const result = projectedProgress(
          row,
          { categoryId, currency, amount: parsed.data },
          start,
          end,
          old && oldCurrency ? { ...old, currency: oldCurrency } : undefined,
        );
        if (result?.status !== 'over') return null;
        return (
          <Text
            key={row.id}
            variant="muted"
            accessibilityLiveRegion="polite"
            className="!text-red-700 dark:!text-red-300"
          >
            This will put {row.category?.name ?? 'overall spending'} over budget by{' '}
            {formatMoney(-result.remaining, currency)}.
          </Text>
        );
      })}
    </>
  );
}
