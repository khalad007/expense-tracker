import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl } from 'react-native';
import { Button, Card, EmptyState, Screen, Skeleton, Text } from '@/components/ui';
import { ManageHeader } from '@/features/management/ManagementUI';
import { MonthSelector } from '@/features/dashboard/components/MonthSelector';
import { useDashboardStore } from '@/store/dashboardStore';
import { startOfMonth, endOfMonth } from '@/lib/dates';
import { useBudgetsWithSpending } from '@/features/budgets/hooks';
import { sortBudgets } from '@/features/budgets/progress';
import { useExpenseByCategory } from '@/features/transactions/hooks';
import { BudgetCard } from '@/features/budgets/components/BudgetCard';
import { UnbudgetedList } from '@/features/budgets/components/UnbudgetedList';

export default function Budgets() {
  const { month: selected, moveMonth, goToToday } = useDashboardStore();
  const current = startOfMonth(new Date());
  const month = selected === null ? current : new Date(selected);
  const dateFrom = month.getTime(),
    dateTo = endOfMonth(month).getTime();
  const budgets = useBudgetsWithSpending(dateFrom, dateTo);
  const expenses = useExpenseByCategory({ dateFrom, dateTo }, 'expense');
  const rows = sortBudgets(budgets.data ?? []);
  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([budgets.refetch(), expenses.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }
  const add = () => router.push('/budgets/edit');
  return (
    <Screen
      scroll
      edges={['left', 'right', 'bottom']}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <ManageHeader title="Budgets" fallback="/" />
      <MonthSelector
        month={month}
        current={dateFrom === current.getTime()}
        onPrevious={() => moveMonth(-1)}
        onNext={() => moveMonth(1)}
        onToday={goToToday}
      />
      {budgets.isError || expenses.isError ? (
        <Card>
          <Text>Could not load budgets.</Text>
          <Button label="Retry" onPress={refresh} />
        </Card>
      ) : budgets.isPending || expenses.isPending ? (
        <>
          <Skeleton className="h-48" />
          <Skeleton className="h-32" />
        </>
      ) : (
        <>
          {rows.length ? (
            <Button label="Add budget" onPress={add} />
          ) : (
            <Card className="gap-3">
              <EmptyState
                icon="wallet-outline"
                title="No budgets yet"
                description="Set a spending limit for every month."
              />
              <Button label="Create first budget" onPress={add} />
            </Card>
          )}
          {rows.map((row) => (
            <BudgetCard key={row.id} row={row} month={month} />
          ))}
          <UnbudgetedList rows={expenses.data} budgets={rows} />
        </>
      )}
    </Screen>
  );
}
