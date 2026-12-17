import {
  calculateBudgetProgress,
  calculatePace,
  sortBudgets,
  projectedProgress,
} from '@/features/budgets/progress';
import { budgetSchema } from '@/features/budgets/schema';
test.each([
  [0, 'safe'],
  [79, 'safe'],
  [80, 'warning'],
  [99, 'warning'],
  [100, 'warning'],
  [101, 'over'],
] as const)('progress at %i%%', (spent, status) => {
  expect(calculateBudgetProgress(100, spent)).toEqual({
    percent: spent,
    status,
    remaining: 100 - spent,
  });
});
test('zero limit', () => {
  expect(calculateBudgetProgress(0, 0)).toEqual({ percent: 0, status: 'safe', remaining: 0 });
  expect(calculateBudgetProgress(0, 1).status).toBe('over');
});
test.each([
  [0, 31, 0, 'not-started'],
  [1, 1, 100, 'ahead'],
  [1, 15, 1500, 'on-track'],
  [1, 29, 2900, 'behind'],
  [2, 1, 2900, 'behind'],
] as const)('leap February viewed on month index %i day %i', (m, d, expected, pace) => {
  expect(calculatePace(2900, 1500, new Date(2024, 1, 1), new Date(2024, m, d))).toEqual({
    expected,
    pace,
  });
});
test('overall first then highest fraction', () => {
  const a = { categoryId: 'a', amount: 50, spent: 40n },
    b = { categoryId: 'b', amount: 100, spent: 60n },
    c = { categoryId: null, amount: 500, spent: 100n };
  expect(sortBudgets([b, c, a])).toEqual([c, a, b]);
});
const form = { currency: 'USD', categoryId: 'food', amount: '1,23' };
test.each(['0', '-1', '1.235'])('reject %s', (amount) =>
  expect(budgetSchema.safeParse({ ...form, amount }).success).toBe(false),
);
test('comma amounts, explicit overall and missing category', () => {
  expect(budgetSchema.parse({ ...form, categoryId: null }).amount).toBe(123);
  for (const categoryId of ['', undefined])
    expect(budgetSchema.safeParse({ ...form, categoryId }).success).toBe(false);
});
test('only deduct an edit already counted for this month and budget', () => {
  const row = { categoryId: 'food', amount: 100, spent: 80n, currency: 'USD' };
  const old = {
    ...row,
    type: 'expense' as const,
    amount: 60,
    id: 'x',
    date: 10,
    createdAt: 0,
    updatedAt: 0,
    note: null,
    accountId: 'a',
  };
  expect(projectedProgress(row, old, 0, 10, old)?.remaining).toBe(20n);
  for (const changes of [
    { date: 11 },
    { categoryId: 'travel' },
    { currency: 'EUR' },
    { type: 'income' as const },
  ]) {
    expect(projectedProgress(row, old, 0, 10, { ...old, ...changes })?.remaining).toBe(-40n);
  }
  expect(
    projectedProgress({ ...row, categoryId: null }, old, 0, 10, { ...old, categoryId: 'travel' })
      ?.remaining,
  ).toBe(20n);
  expect(projectedProgress(row, { ...old, currency: 'EUR' }, 0, 10)).toBeNull();
});
