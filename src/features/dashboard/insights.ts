import { endOfMonth, startOfMonth } from '@/lib/dates';

export function averageDailySpend(expenses: bigint, month: Date, now = new Date()): bigint {
  const days = BigInt(
    startOfMonth(month).getTime() === startOfMonth(now).getTime()
      ? now.getDate()
      : endOfMonth(month).getDate(),
  );
  return (expenses + days / 2n) / days;
}

export function roundExpensePercentage(percentage: number): number {
  if (!Number.isFinite(percentage)) return 0;
  return Math.round(Math.max(0, Math.min(100, percentage)) * 10) / 10;
}
