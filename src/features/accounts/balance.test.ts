import { calculateAccountBalance } from '@/features/accounts/balance';

test.each([
  [100, 50, 0, 150],
  [100, 0, 40, 60],
  [100, 0, 200, -100],
  [100, 0, 100, 0],
])(
  'combines %s initial, %s income and %s expense as %s cents',
  (initial, income, expense, expected) => {
    expect(calculateAccountBalance(initial, income, expense)).toBe(expected);
  },
);
