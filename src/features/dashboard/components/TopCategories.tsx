import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { Card, ProgressBar, SectionTitle, Text } from '@/components/ui';
import { roundExpensePercentage } from '@/features/dashboard/insights';
import type { getTopExpenseCategories } from '@/features/transactions/repository';
import { formatMoney } from '@/lib/money';

export function TopCategories({
  rows,
  primary,
}: {
  rows: Awaited<ReturnType<typeof getTopExpenseCategories>>;
  primary: string;
}) {
  const currency = rows.some((row) => row.currency === primary) ? primary : rows[0]?.currency;
  return (
    <Card className="gap-4">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <SectionTitle>Top spending categories</SectionTitle>
        {currency && <Text variant="caption">{currency}</Text>}
      </View>
      {!currency && <Text variant="muted">No expenses for this month.</Text>}
      {rows
        .filter((row) => row.currency === currency)
        .map(({ categoryId, name, icon, color, total, percentage, currency: code }) => (
          <View key={categoryId} className="flex-row items-center gap-3">
            <View
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: color }}
            >
              <Ionicons name={icon} color="white" size={19} />
            </View>
            <View className="min-w-0 flex-1 gap-2">
              <View className="flex-row flex-wrap justify-between gap-x-2">
                <Text className="font-semibold">{name}</Text>
                <Text variant="caption">
                  {formatMoney(total, code)} · {roundExpensePercentage(percentage)}%
                </Text>
              </View>
              <ProgressBar percentage={percentage} color={color} />
            </View>
          </View>
        ))}
    </Card>
  );
}
