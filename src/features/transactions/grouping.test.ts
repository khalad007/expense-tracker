import { groupTransactionsByDate, totalsByCurrency } from '@/features/transactions/grouping';
import type { TransactionWithDetails } from '@/features/transactions/repository';

const today = new Date(2027, 0, 15, 12);

function entry(
  id: string,
  type: 'income' | 'expense',
  amount: number,
  date: Date,
  currency = 'USD',
): TransactionWithDetails {
  return {
    transaction: {
      id,
      type,
      amount,
      date: date.getTime(),
      categoryId: type,
      accountId: currency,
      note: null,
      createdAt: 0,
      updatedAt: 0,
    },
    category: {
      id: type,
      name: type,
      type,
      icon: 'wallet-outline',
      color: '#ffffff',
      isDefault: true,
      createdAt: 0,
    },
    account: {
      id: currency,
      name: 'Cash',
      type: 'cash',
      currency,
      initialBalance: 0,
      createdAt: 0,
      updatedAt: 0,
    },
  };
}

test('groups local calendar dates newest first, keeps row order, and totals cents', () => {
  const previous = entry('1', 'expense', 125, new Date(2027, 0, 14, 23, 59));
  const expense = entry('2', 'expense', 875, new Date(2027, 0, 15, 18));
  const income = entry('3', 'income', 1000, new Date(2027, 0, 15, 1));
  const sections = groupTransactionsByDate([previous, expense, income], today);
  expect(sections).toMatchObject([
    { title: 'Today', totalIncome: 1000, totalExpense: 875, net: 125, data: [expense, income] },
    { title: 'Yesterday', totalIncome: 0, totalExpense: 125, net: -125, data: [previous] },
  ]);
  expect(sections[0].dateKey).not.toEqual(sections[1].dateKey);
});

test('returns an empty array for an empty list', () => {
  expect(groupTransactionsByDate([], today)).toEqual([]);
});

test('retains exact cents when a total exceeds the safe number range', () => {
  const items = [
    entry('1', 'income', Number.MAX_SAFE_INTEGER, today),
    entry('2', 'income', 2, today),
    entry('3', 'expense', 1, today),
  ];
  expect(groupTransactionsByDate(items, today)[0]).toMatchObject({
    totalIncome: 9007199254740993n,
    totalExpense: 1,
    net: 9007199254740992n,
  });
  expect(totalsByCurrency(items)[0].income).toBe(9007199254740993n);
});

test('display totals keep different currencies separate', () => {
  expect(
    totalsByCurrency([entry('1', 'expense', 50, today), entry('2', 'income', 100, today, 'EUR')]),
  ).toEqual([
    { currency: 'USD', income: 0, expense: 50, net: -50 },
    { currency: 'EUR', income: 100, expense: 0, net: 100 },
  ]);
});
