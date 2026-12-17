import { startOfMonth, endOfMonth } from '@/lib/dates';
import type { Transaction } from '@/db/schema';

type Limit = { categoryId: string | null; amount: number; spent: number | bigint };
export function calculateBudgetProgress<T extends number | bigint>(budgetAmount: number, spent: T) {
  const limit = BigInt(budgetAmount),
    used = BigInt(spent);
  const status = used > limit ? 'over' : limit > 0n && used * 5n >= limit * 4n ? 'warning' : 'safe';
  const remaining = typeof spent === 'bigint' ? limit - used : budgetAmount - Number(spent);
  return {
    percent: budgetAmount > 0 ? (Number(used) * 100) / budgetAmount : used > 0n ? 100 : 0,
    remaining,
    status,
  } as const;
}
export function calculatePace(
  budgetAmount: number,
  spent: number | bigint,
  monthStart: Date,
  today: Date,
) {
  const days = endOfMonth(monthStart).getDate();
  const elapsed =
    today < startOfMonth(monthStart) ? 0 : today > endOfMonth(monthStart) ? days : today.getDate();
  const expected = Number(
    (BigInt(budgetAmount) * BigInt(elapsed) + BigInt(Math.floor(days / 2))) / BigInt(days),
  );
  const pace = !elapsed
    ? 'not-started'
    : spent > expected
      ? 'ahead'
      : spent < expected
        ? 'behind'
        : 'on-track';
  return { expected, pace } as const;
}
export function sortBudgets<T extends Limit>(rows: readonly T[]) {
  const percent = (row: T) => calculateBudgetProgress(row.amount, row.spent).percent;
  return [...rows].sort(
    (a, b) =>
      Number(b.categoryId === null) - Number(a.categoryId === null) || percent(b) - percent(a),
  );
}
export function projectedProgress(
  row: Limit & { currency: string },
  draft: { categoryId: string; currency: string; amount: number },
  start: number,
  end: number,
  old?: Transaction & { currency: string },
) {
  const matches = (item: typeof draft) =>
    item.currency === row.currency &&
    (row.categoryId === null || item.categoryId === row.categoryId);
  if (!matches(draft)) return null;
  const previous =
    old?.type === 'expense' && old.date >= start && old.date <= end && matches(old)
      ? old.amount
      : 0;
  return calculateBudgetProgress(
    row.amount,
    BigInt(row.spent) - BigInt(previous) + BigInt(draft.amount),
  );
}
