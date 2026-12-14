import { View } from 'react-native';
import { Card, Text } from '@/components/ui';
import { formatMoney } from '@/lib/money';

export function CurrencyBreakdown({
  totals,
  primary,
}: {
  totals: ReadonlyMap<string, bigint>;
  primary: string;
}) {
  const remaining = [...totals].filter(([currency]) => currency !== primary);
  if (!remaining.length) return null;
  return (
    <View className="flex-row flex-wrap gap-x-4 gap-y-1">
      {remaining.map(([currency, total]) => (
        <Text key={currency} variant="caption">
          {currency} {formatMoney(total, currency)}
        </Text>
      ))}
    </View>
  );
}

export function BalanceCard({
  totals,
  primary,
}: {
  totals: ReadonlyMap<string, bigint>;
  primary: string;
}) {
  const total = totals.get(primary) ?? 0n;
  return (
    <Card className="gap-2">
      <Text variant="muted">Total balance</Text>
      <Text variant="title" className={total < 0n ? '!text-red-700 dark:!text-red-300' : ''}>
        {formatMoney(total, primary)}
      </Text>
      <CurrencyBreakdown totals={totals} primary={primary} />
    </Card>
  );
}
