import type { TransactionWithDetails } from '@/features/transactions/repository';
import { type DateFormat, formatSectionTitle, startOfDay } from '@/lib/dates';

type MinorTotal = number | bigint;
type Totals = { income: bigint; expense: bigint };

function minorTotal(value: bigint): MinorTotal {
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) ? numeric : value;
}

export type TransactionSection = {
  title: string;
  dateKey: string;
  totalIncome: MinorTotal;
  totalExpense: MinorTotal;
  net: MinorTotal;
  data: TransactionWithDetails[];
};

export function groupTransactionsByDate(
  transactions: readonly TransactionWithDetails[],
  now = new Date(),
  format?: DateFormat,
): TransactionSection[] {
  const days = new Map<number, { data: TransactionWithDetails[]; totals: Totals }>();

  for (const item of transactions) {
    const date = startOfDay(new Date(item.transaction.date));
    const day = date.getTime();
    let section = days.get(day);
    if (!section) {
      section = { data: [], totals: { income: 0n, expense: 0n } };
      days.set(day, section);
    }
    section.data.push(item);
    section.totals[item.transaction.type] += BigInt(item.transaction.amount);
  }
  return [...days]
    .sort(([left], [right]) => right - left)
    .map(
      ([
        day,
        {
          data,
          totals: { income, expense },
        },
      ]) => ({
        title: formatSectionTitle(new Date(day), now, format),
        dateKey: String(day),
        totalIncome: minorTotal(income),
        totalExpense: minorTotal(expense),
        net: minorTotal(income - expense),
        data,
      }),
    );
}

/** Each account supplies a currency, so display subtotals independently. */
export function totalsByCurrency(transactions: readonly TransactionWithDetails[]) {
  const totals = new Map<string, Totals>();
  for (const { account, transaction } of transactions) {
    const currency = account.currency.toUpperCase();
    const total = totals.get(currency) ?? { income: 0n, expense: 0n };
    total[transaction.type] += BigInt(transaction.amount);
    totals.set(currency, total);
  }
  return [...totals].map(([currency, { income, expense }]) => ({
    currency,
    income: minorTotal(income),
    expense: minorTotal(expense),
    net: minorTotal(income - expense),
  }));
}
