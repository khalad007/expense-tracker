import { serializeTransactionsToCsv, columns } from '@/features/data/csv';
import { parseCsv, previewCsv, duplicateKey } from '@/features/data/csvImport';
import { serializeBackup, validateBackup, type Snapshot } from '@/features/data/backup';
import { localeDefaults, parseSettings } from '@/features/settings/settings';
import { pickDisplayCurrency } from '@/features/dashboard/currency';
import { formatDate } from '@/lib/dates';

const account = {
  id: 'a',
  name: 'Cash',
  type: 'cash' as const,
  currency: 'USD',
  initialBalance: 0,
  createdAt: 1,
  updatedAt: 1,
};
const category = {
  id: 'c',
  name: 'Food',
  type: 'expense' as const,
  icon: 'restaurant-outline' as const,
  color: '#123456',
  isDefault: true,
  createdAt: 1,
};
const transaction = {
  id: 't',
  amount: 1250,
  categoryId: 'c',
  accountId: 'a',
  type: 'expense' as const,
  note: '=1, "two"\r\nthree',
  createdAt: 1,
  updatedAt: 1,
  date: new Date(2024, 1, 29, 14).getTime(),
};
const snapshot: Snapshot = {
  accounts: [account],
  categories: [category],
  transactions: [transaction],
  budgets: [{ id: 'b', categoryId: 'c', currency: 'USD', amount: 100, createdAt: 1, updatedAt: 1 }],
  app_settings: [{ key: 'defaultAccountId', value: 'a', updatedAt: 1 }],
};
const header = columns.join(',');
const csv = serializeTransactionsToCsv([{ transaction, account, category }]);
test('BOM, local date, cents, multiline quotes, CRLF, and injection escape round trip', () => {
  expect(csv).toBe(
    '\uFEFF' + header + '\r\n2024-02-29,expense,12.50,USD,Food,Cash,"\'=1, ""two""\r\nthree"\r\n',
  );
  expect(serializeTransactionsToCsv([])).toBe('\uFEFF' + header + '\r\n');
  expect(previewCsv(csv, 'MDY', snapshot).valid[0]).toMatchObject({
    duplicate: true,
    data: { note: transaction.note, amount: 1250 },
  });
});
test.each(['+', '-', '@', '=', ' ' + '='])('formula protection %s', (prefix) => {
  const note = prefix + 'SUM(A1)';
  expect(
    parseCsv(
      serializeTransactionsToCsv([{ transaction: { ...transaction, note }, account, category }]),
    )[1].cells[6],
  ).toBe("'" + note);
});
test('parser handles blank lines, CRLF, escaped quotes, LF and ragged records', () => {
  expect(parseCsv('\uFEFFa,b\r\n\n"c,d","e""f"\nlast')).toEqual([
    { row: 1, cells: ['a', 'b'] },
    { row: 3, cells: ['c,d', 'e"f'] },
    { row: 4, cells: ['last'] },
  ]);
  expect(previewCsv(header + '\n\nshort,row', 'DMY', snapshot).errors[0].row).toBe(3);
  expect(() => parseCsv('"open')).toThrow();
  expect(() => parseCsv('a,"bad"x')).toThrow();
});
test.each([
  '31/02/2024,expense,10',
  '01/01/2024,expense,bad',
  '01/01/2024,expense,-10',
  '01/01/2024,x,10',
  '01/01/2024,expense,"1,000"',
  '01/01/2024,expense,0',
])('invalid row %s', (start) => {
  expect(
    previewCsv(header + '\n' + start + ',USD,Food,Cash,', 'DMY', snapshot).errors,
  ).toHaveLength(1);
});
test.each([
  ['DMY', '29/02/2024'],
  ['MDY', '02/29/2024'],
  ['YMD', '2024/02/29'],
] as const)('valid %s row with comma decimals', (format, date) => {
  const result = previewCsv(
    header + '\n' + date + ',expense,"12,50",USD,food,cash,',
    format,
    snapshot,
  );
  expect(result.valid[0].data.amount).toBe(1250);
  expect(formatDate(new Date(result.valid[0].data.date), format)).toBe(date);
  expect(result.valid[0].duplicate).toBe(false);
});
test('duplicate key uses local day and ignores case, but distinguishes notes', () => {
  const row = { ...transaction, category: 'Food', account: 'Cash' };
  expect(duplicateKey(row)).toBe(duplicateKey({ ...row, category: 'food', date: row.date + 1 }));
  expect(duplicateKey(row)).not.toBe(duplicateKey({ ...row, note: null }));
});
test('unknown names, conflicts and duplicates within file', () => {
  const line = '\n2024-01-01,expense,1,EUR,New,Bank,';
  const result = previewCsv(header + line + line + line.replace('EUR', 'USD'), 'YMD', snapshot);
  expect(result.accounts).toEqual(['Bank (EUR)']);
  expect(result.categories).toHaveLength(1);
  expect(result.valid[1].duplicate).toBe(true);
  expect(result.errors).toHaveLength(1);
});
test('strict backup format, references and versions', () => {
  const file = serializeBackup(snapshot, '1.0', '2026-01-01T00:00:00.000Z');
  const data = validateBackup(file);
  expect(data.accounts).toEqual(snapshot.accounts);
  for (const patch of [
    { schemaVersion: 2 },
    { transactions: [{ ...transaction, categoryId: 'missing' }] },
    { budgets: undefined },
    { unknown: true },
    { accounts: [{ ...account, extra: 1 }] },
    { categories: [{ ...category, type: 'income' }] },
    { app_settings: [{ key: 'defaultAccountId', value: 'gone', updatedAt: 1 }] },
    { budgets: [...snapshot.budgets, ...snapshot.budgets] },
  ]) {
    expect(() => validateBackup({ ...data, ...patch })).toThrow();
  }
});
test('invalid settings, deleted account, locale defaults and preferred currency ties', () => {
  const defaults = localeDefaults('ZZZ', true, 'en-US');
  expect(defaults).toEqual({
    themeMode: 'system',
    defaultAccountId: null,
    dateFormat: 'MDY',
    firstDayOfWeek: 'sunday',
    defaultCurrency: 'USD',
  });
  expect(
    parseSettings(
      {
        defaultAccountId: 'gone',
        themeMode: 'blue',
        dateFormat: 42,
        defaultCurrency: 'XYZ',
        firstDayOfWeek: 'friday',
      },
      defaults,
      new Set(),
    ),
  ).toEqual(defaults);
  expect(
    parseSettings({ defaultAccountId: 'a', themeMode: 'dark' }, defaults, new Set(['a'])),
  ).toMatchObject({ defaultAccountId: 'a', themeMode: 'dark' });
  expect(localeDefaults('GBP', false, 'en-GB').dateFormat).toBe('DMY');
  expect(
    pickDisplayCurrency(
      ['EUR', 'USD'].map((currency) => ({ currency, maxAccountTransactions: 1 })),
      'USD',
    ),
  ).toBe('USD');
});
