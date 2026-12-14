import { accountSchema } from '@/features/accounts/schema';

const valid = { name: ' Cash ', type: 'cash', currency: 'USD', initialBalance: '0' };

test.each([
  ['-12.34', -1234],
  ['-12,34', -1234],
  ['0', 0],
])('parses balance %s as %s cents', (initialBalance, cents) => {
  expect(accountSchema.parse({ ...valid, initialBalance }).initialBalance).toBe(cents);
});

test('rejects three decimals and unsupported currencies', () => {
  expect(accountSchema.safeParse({ ...valid, initialBalance: '1.234' }).success).toBe(false);
  expect(accountSchema.safeParse({ ...valid, currency: 'BTC' }).success).toBe(false);
});
