import { averageDailySpend, roundExpensePercentage } from '@/features/dashboard/insights';

const now = new Date(2026, 11, 14, 15);

test('averages current expenses across calendar days elapsed, including today', () => {
  expect(averageDailySpend(147n, new Date(2026, 11, 1), now)).toBe(11n);
});

test('uses the entire length of a past month, including leap February', () => {
  expect(averageDailySpend(3000n, new Date(2026, 10, 1), now)).toBe(100n);
  expect(averageDailySpend(2900n, new Date(2024, 1, 1), now)).toBe(100n);
});

test('zero expenses produce a zero daily average', () => {
  expect(averageDailySpend(0n, now, now)).toBe(0n);
});

test('rounds SQL shares to a tenth of a percentage point', () => {
  expect(roundExpensePercentage(100 / 3)).toBe(33.3);
  expect(roundExpensePercentage(200 / 3)).toBe(66.7);
  expect(roundExpensePercentage(100)).toBe(100);
  expect(roundExpensePercentage(0)).toBe(0);
  expect(roundExpensePercentage(0 / 0)).toBe(0);
});
