import { maximumTransactionDate, transactionFormSchema } from '@/features/transactions/schema';

const valid = {
  type: 'expense',
  amount: '19.99',
  categoryId: 'food',
  accountId: 'cash',
  date: new Date(),
};

test.each([
  ['19.99', 1999],
  ['12,50', 1250],
  ['.50', 50],
  ['1', 100],
])('parses %s to %s cents', (amount, minor) =>
  expect(transactionFormSchema.parse({ ...valid, amount }).amount).toBe(minor),
);

test.each(['0', '-1', '1.234', '', '1e3', '90071992547409.92'])('rejects amount %s', (amount) => {
  expect(transactionFormSchema.safeParse({ ...valid, amount }).success).toBe(false);
});

test('preserves exact cents at the upper safe integer boundary', () => {
  expect(transactionFormSchema.parse({ ...valid, amount: '90071992547409.91' }).amount).toBe(
    Number.MAX_SAFE_INTEGER,
  );
});

test('requires a category', () => {
  const { categoryId: _categoryId, ...input } = valid;
  expect(transactionFormSchema.safeParse(input).success).toBe(false);
  expect(transactionFormSchema.safeParse({ ...valid, categoryId: '' }).success).toBe(false);
});

test('rejects notes over 200 characters', () => {
  expect(transactionFormSchema.safeParse({ ...valid, note: 'x'.repeat(201) }).success).toBe(false);
});

test('allows tomorrow and rejects dates beyond tomorrow', () => {
  const max = maximumTransactionDate();
  expect(transactionFormSchema.safeParse({ ...valid, date: max }).success).toBe(true);
  expect(
    transactionFormSchema.safeParse({ ...valid, date: new Date(max.getTime() + 1) }).success,
  ).toBe(false);
});
