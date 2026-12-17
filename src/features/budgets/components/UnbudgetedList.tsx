import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, SectionTitle, Text } from '@/components/ui';
import { ItemIcon } from '@/features/management/ManagementUI';
import type { getExpenseByCategory } from '@/features/transactions/repository';
import type { Budget } from '@/db/schema';
import { formatMoney } from '@/lib/money';

export function UnbudgetedList({
  rows,
  budgets,
}: {
  rows: Awaited<ReturnType<typeof getExpenseByCategory>>;
  budgets: Budget[];
}) {
  const covered = new Set(budgets.map((b) => b.currency + ':' + b.categoryId));
  const missing = rows.filter((r) => !covered.has(r.currency + ':' + r.categoryId));
  if (!missing.length) return null;
  return (
    <Card className="gap-3">
      <SectionTitle>Not budgeted yet</SectionTitle>
      {missing.map(({ categoryId, currency, name, color, icon, total }) => (
        <View key={currency + categoryId} className="flex-row items-center gap-2">
          <ItemIcon icon={icon} color={color} />
          <View className="flex-1">
            <Text>{name}</Text>
            <Text variant="muted">
              {currency} · {formatMoney(total, currency)}
            </Text>
          </View>
          <Button
            label="Set budget"
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/budgets/edit', params: { categoryId, currency } })
            }
          />
        </View>
      ))}
    </Card>
  );
}
