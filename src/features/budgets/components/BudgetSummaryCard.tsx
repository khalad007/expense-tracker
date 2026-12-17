import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Text, SectionTitle } from '@/components/ui';
import { BudgetProgressBar } from '@/features/budgets/components/BudgetProgressBar';
import { calculateBudgetProgress } from '@/features/budgets/progress';
import type { BudgetWithSpending } from '@/features/budgets/repository';
import { formatMoney } from '@/lib/money';

export function BudgetSummaryCard({ rows }: { rows: BudgetWithSpending[] }) {
  const overall = rows.filter((row) => !row.categoryId);
  const over = rows.filter((row) => row.spent > row.amount).length;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/budgets')}
      className="active:opacity-70"
    >
      <Card className="gap-3">
        <View className="flex-row justify-between">
          <SectionTitle>Budgets</SectionTitle>
          <Text className="!text-blue-700 dark:!text-blue-300">View ›</Text>
        </View>
        {overall.map(({ id, amount, currency, spent }) => (
          <View key={id} className="gap-2">
            <Text>
              {currency} · {formatMoney(spent, currency)} of {formatMoney(amount, currency)}
            </Text>
            <BudgetProgressBar progress={calculateBudgetProgress(amount, spent)} />
          </View>
        ))}
        {(!overall.length || over > 0) && (
          <Text variant="muted" className={over ? '!text-red-700 dark:!text-red-300' : ''}>
            {rows.length ? over + ' over the limit' : 'Set a monthly spending limit'}
          </Text>
        )}
      </Card>
    </Pressable>
  );
}
