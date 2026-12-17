import { formatDate } from '@/lib/dates';
import { fromMinorUnits, toMinorUnits } from '@/lib/money';
import { minorToEntry } from '@/lib/amountSchema';
import type { TransactionWithDetails } from '@/features/transactions/repository';

export const columns = ['date', 'type', 'amount', 'currency', 'category', 'account', 'note'];
function escapeCell(input: string) {
  const cell = /^(?:'|\s*[=+@-])/.test(input) ? "'" + input : input;
  return /[",\r\n]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
}
function decimal(amount: number) {
  const value = fromMinorUnits(amount);
  // Preserve cents even above the floating-point precision of a major-unit number.
  return amount < 2 ** 51 && toMinorUnits(value) === amount
    ? value.toFixed(2)
    : minorToEntry(amount);
}
export function serializeTransactionsToCsv(rows: readonly TransactionWithDetails[]) {
  const lines = rows.map(({ transaction: t, account, category }) =>
    [
      formatDate(new Date(t.date), 'YMD', '-'),
      t.type,
      decimal(t.amount),
      account.currency,
      category.name,
      account.name,
      t.note ?? '',
    ]
      .map(escapeCell)
      .join(','),
  );
  return '\uFEFF' + [columns.join(','), ...lines].join('\r\n') + '\r\n';
}
