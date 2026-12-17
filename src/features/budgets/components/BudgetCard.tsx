import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Text } from '@/components/ui';
import { ItemIcon } from '@/features/management/ManagementUI';
import { BudgetProgressBar } from '@/features/budgets/components/BudgetProgressBar';
import { calculateBudgetProgress, calculatePace } from '@/features/budgets/progress';
import type { BudgetWithSpending } from '@/features/budgets/repository';
import { formatMoney } from '@/lib/money';

export function BudgetCard({ row, month }: { row: BudgetWithSpending; month: Date }) {
  const { id, category, spent, amount, currency } = row;
  const progress = calculateBudgetProgress(amount, spent);
  const { percent, remaining, status } = progress;
  const money = (value: bigint | number) => formatMoney(value, currency);
  const { expected, pace } = calculatePace(amount, spent, month, new Date());
  const paceLabel = {
    'on-track': 'On pace',
    ahead: 'Ahead of pace',
    behind: 'Behind pace',
    'not-started': 'Month hasn’t started',
  }[pace];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/budgets/edit', params: { id } })}
      className="active:opacity-70"
    >
      <Card className="gap-3">
        <View className="flex-row items-center gap-3">
          <ItemIcon icon={category?.icon ?? 'wallet-outline'} color={category?.color} />
          <View className="flex-1">
            <Text variant="subtitle">{category?.name ?? 'Overall'}</Text>
            <Text variant="caption">{currency}</Text>
          </View>
          <Text className="font-semibold">{Number(percent.toFixed(1))}%</Text>
        </View>
        <Text variant={category ? 'body' : 'subtitle'}>
          {money(spent)}
          {category ? ' / ' : ' of '}
          {money(amount)}
        </Text>
        <BudgetProgressBar progress={progress} large={!category} />
        <Text
          className={
            status === 'over'
              ? 'font-semibold !text-red-700 dark:!text-red-300'
              : status === 'warning'
                ? '!text-orange-700 dark:!text-orange-300'
                : ''
          }
        >
          {remaining < 0 ? 'Over by ' + money(-remaining) : money(remaining) + ' remaining'}
        </Text>
        {!category && (
          <Text variant="muted">
            {paceLabel} · {money(expected)} expected
          </Text>
        )}
      </Card>
    </Pressable>
  );
}
