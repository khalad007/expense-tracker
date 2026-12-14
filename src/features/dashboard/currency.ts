type CurrencyActivity = { currency: string; maxAccountTransactions: number };

export function pickDisplayCurrency(rows: readonly CurrencyActivity[]): string {
  const ranked = [...rows].sort(
    (a, b) =>
      b.maxAccountTransactions - a.maxAccountTransactions || a.currency.localeCompare(b.currency),
  );
  return ranked[0]?.currency.toUpperCase() ?? 'USD';
}

export function groupTotalsByCurrency(
  rows: readonly { currency: string; total: number | bigint }[],
) {
  const totals = new Map<string, bigint>();
  for (const { currency, total } of rows) {
    const code = currency.toUpperCase();
    totals.set(code, (totals.get(code) ?? 0n) + BigInt(total));
  }
  return totals;
}
