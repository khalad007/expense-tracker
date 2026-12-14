import type { IconName } from '@/constants/icons';
import { localDatePeriods, type DateRange } from '@/lib/dates';

export { formatCompactNumber } from '@/lib/money';

export type CategorySlice = {
  categoryId: string;
  name: string;
  icon: IconName;
  color: string;
  total: bigint;
  percentage: number;
};

export function sliceAtFraction(slices: readonly CategorySlice[], fraction: number) {
  const total = slices.reduce((sum, slice) => sum + Number(slice.total), 0);
  if (!total) return undefined;
  const target = fraction * total;
  let edge = 0;
  return slices.find((slice) => {
    edge += Number(slice.total);
    return target < edge;
  });
}

export function groupSmallSlices(
  rows: readonly CategorySlice[],
  otherColor = '#64748b',
): CategorySlice[] {
  const positive = rows
    .filter(({ total }) => total > 0n)
    .sort((a, b) =>
      a.total === b.total ? a.categoryId.localeCompare(b.categoryId) : a.total > b.total ? -1 : 1,
    );
  const total = positive.reduce((sum, row) => sum + row.total, 0n);
  if (!total) return [];
  const large = positive.filter((row) => row.total * 100n >= total * 3n);
  const needsOther = large.length < positive.length || large.length > 8;
  const shown = large.slice(0, needsOther ? 7 : 8);
  const percentage = (amount: bigint) => Number((amount * 10000n + total / 2n) / total) / 100;
  const slices = shown.map((row) => ({ ...row, percentage: percentage(row.total) }));
  if (needsOther) {
    const rest = total - shown.reduce((sum, row) => sum + row.total, 0n);
    slices.push({
      categoryId: 'grouped-other',
      name: 'Other',
      icon: 'ellipsis-horizontal-circle-outline',
      color: otherColor,
      total: rest,
      percentage: percentage(rest),
    });
  }
  return slices;
}

export type MonthlyPoint = { month: number; income: bigint; expense: bigint };

export function fillMonthlyGaps(rows: readonly MonthlyPoint[], range: DateRange): MonthlyPoint[] {
  const byMonth = new Map(rows.map((row) => [row.month, row]));
  return localDatePeriods(range, 'month').map(
    ({ key }) => byMonth.get(key) ?? { month: key, income: 0n, expense: 0n },
  );
}

export type TrendPoint = { day: number; total: bigint };

export function bucketDailyTotals(rows: readonly TrendPoint[], range: DateRange) {
  const days = localDatePeriods(range, 'day');
  const totals = new Map(rows.map((row) => [row.day, row.total]));
  const bucketSize = days.length > 90 ? 7 * Math.ceil(days.length / (90 * 7)) : 1;
  const points: TrendPoint[] = [];
  for (let index = 0; index < days.length; index += bucketSize) {
    const window = days.slice(index, index + bucketSize);
    points.push({
      day: window[0].key,
      total: window.reduce((sum, day) => sum + (totals.get(day.key) ?? 0n), 0n),
    });
  }
  return { points, bucketSize, days: days.length };
}
