import { groupTotalsByCurrency, pickDisplayCurrency } from '@/features/dashboard/currency';

test('uses the only currency and merges totals with the same code', () => {
  expect(pickDisplayCurrency([{ currency: 'BDT', maxAccountTransactions: 0 }])).toBe('BDT');
  expect(
    groupTotalsByCurrency([
      { currency: 'BDT', total: 200 },
      { currency: 'bdt', total: -50n },
    ]),
  ).toEqual(new Map([['BDT', 150n]]));
});

test('chooses the most active account currency and keeps currencies separate', () => {
  expect(
    pickDisplayCurrency([
      { currency: 'USD', maxAccountTransactions: 2 },
      { currency: 'BDT', maxAccountTransactions: 4 },
    ]),
  ).toBe('BDT');
  expect(
    groupTotalsByCurrency([
      { currency: 'USD', total: 200 },
      { currency: 'BDT', total: 500 },
    ]),
  ).toEqual(
    new Map([
      ['USD', 200n],
      ['BDT', 500n],
    ]),
  );
});

test('breaks ties alphabetically and defaults an empty ledger to USD', () => {
  expect(
    pickDisplayCurrency([
      { currency: 'USD', maxAccountTransactions: 3 },
      { currency: 'EUR', maxAccountTransactions: 3 },
    ]),
  ).toBe('EUR');
  expect(pickDisplayCurrency([])).toBe('USD');
  expect(groupTotalsByCurrency([]).size).toBe(0);
});
