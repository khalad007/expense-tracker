import { useSettingsStore } from '@/store/settingsStore';
import { BudgetSummaryCard } from '@/features/budgets/components/BudgetSummaryCard';
import { useBudgetsWithSpending } from '@/features/budgets/hooks';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl, View } from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  FAB,
  Screen,
  SectionTitle,
  Skeleton,
  StatCard,
  Text,
} from '@/components/ui';
import { useTotalBalance } from '@/features/accounts/hooks';
import { BalanceCard, CurrencyBreakdown } from '@/features/dashboard/components/BalanceCard';
import { MonthSelector } from '@/features/dashboard/components/MonthSelector';
import { RecentTransactions } from '@/features/dashboard/components/RecentTransactions';
import { TopCategories } from '@/features/dashboard/components/TopCategories';
import { groupTotalsByCurrency, pickDisplayCurrency } from '@/features/dashboard/currency';
import { averageDailySpend } from '@/features/dashboard/insights';
import {
  useDailyExpenseTotals,
  useMonthSummary,
  useRecentTransactions,
  useTopExpenseCategories,
} from '@/features/transactions/hooks';
import { useTheme } from '@/hooks/useTheme';
import { endOfMonth, startOfMonth } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useDashboardStore } from '@/store/dashboardStore';

const add = () => router.push('/add-transaction');
const seeAll = () => router.navigate('/transactions');
const edit = (id: string) => router.push({ pathname: '/add-transaction', params: { id } });

export default function Home() {
  const { colors } = useTheme();
  const preferred = useSettingsStore((s) => s.defaultCurrency);
  const selected = useDashboardStore((state) => state.month);
  const moveMonth = useDashboardStore((state) => state.moveMonth);
  const goToToday = useDashboardStore((state) => state.goToToday);
  const now = new Date();
  const month = selected === null ? startOfMonth(now) : new Date(selected);
  const current = month.getTime() === startOfMonth(now).getTime();
  const start = month.getTime();
  const end = endOfMonth(month).getTime();
  const balances = useTotalBalance();
  const summary = useMonthSummary(start, end);
  const daily = useDailyExpenseTotals(start, end);
  const top = useTopExpenseCategories(start, end);
  const recent = useRecentTransactions();
  const budgets = useBudgetsWithSpending(start, end);
  const queries = [budgets, balances, summary, daily, top, recent];
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all(queries.map((query) => query.refetch()));
    } finally {
      setRefreshing(false);
    }
  }

  const balanceRows = balances.data ?? [];
  const primary = pickDisplayCurrency(balanceRows, preferred);
  const balanceTotals = groupTotalsByCurrency(balanceRows);
  const monthRows = summary.data ?? [];
  const currencies = [
    ...new Set([...balanceTotals.keys(), ...monthRows.map(({ currency }) => currency)]),
  ];
  const metric = (field: 'income' | 'expense' | 'net') =>
    new Map(
      currencies.map((currency) => [
        currency,
        monthRows.find((row) => row.currency === currency)?.[field] ?? 0n,
      ]),
    );
  const income = metric('income');
  const expense = metric('expense');
  const net = metric('net');
  const expenses = new Map(daily.data?.map(({ currency, monthTotal }) => [currency, monthTotal]));
  const average = new Map(
    currencies.map((currency) => [
      currency,
      averageDailySpend(expenses.get(currency) ?? 0n, month, now),
    ]),
  );
  const count = monthRows.reduce((sum, row) => sum + row.transactionCount, 0);
  const money = (totals: ReadonlyMap<string, bigint>) =>
    formatMoney(totals.get(primary) ?? 0n, primary);
  const loading = queries.some((query) => query.isPending);
  const error = queries.some((query) => query.isError);
  const empty = recent.data?.length === 0;

  return (
    <Screen
      scroll
      edges={['left', 'right']}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.primary}
        />
      }
      overlay={<FAB icon="add" label="Add transaction" onPress={add} />}
    >
      <View className="flex-row flex-wrap items-start justify-between gap-3">
        <Text variant="title" accessibilityRole="header">
          Welcome back
        </Text>
        <MonthSelector
          month={month}
          current={current}
          onPrevious={() => moveMonth(-1)}
          onNext={() => moveMonth(1)}
          onToday={goToToday}
        />
      </View>
      {Platform.OS === 'web' && (
        <Button
          label="Refresh"
          variant="ghost"
          loading={refreshing}
          onPress={() => void refresh()}
        />
      )}
      {error ? (
        <Card className="gap-2">
          <Text accessibilityRole="alert">Could not load the dashboard.</Text>
          <Button label="Retry" variant="secondary" onPress={() => void refresh()} />
        </Card>
      ) : loading ? (
        <View
          className="gap-3"
          accessibilityLabel="Loading dashboard"
          accessibilityState={{ busy: true }}
        >
          <Skeleton className="h-28" />
          <View className="flex-row gap-3">
            <Skeleton className="h-24 flex-1" />
            <Skeleton className="h-24 flex-1" />
          </View>
          <Skeleton className="h-32" />
        </View>
      ) : (
        <>
          <BalanceCard totals={balanceTotals} primary={primary} />
          {empty && <BudgetSummaryCard rows={budgets.data ?? []} />}
          {empty ? (
            <Card className="gap-3">
              <EmptyState
                icon="wallet-outline"
                title="No transactions yet"
                description="Add your first transaction to see income and spending here."
              />
              <Button label="Add your first transaction" onPress={add} />
            </Card>
          ) : (
            <>
              <View className="flex-row gap-3">
                <StatCard
                  label="Income"
                  icon="arrow-down"
                  tint={colors.income}
                  value={money(income)}
                >
                  <CurrencyBreakdown totals={income} primary={primary} />
                </StatCard>
                <StatCard
                  label="Expense"
                  icon="arrow-up"
                  tint={colors.expense}
                  value={money(expense)}
                >
                  <CurrencyBreakdown totals={expense} primary={primary} />
                </StatCard>
              </View>
              <Card className="gap-3">
                <SectionTitle>{current ? 'This month' : 'Month insights'}</SectionTitle>
                {count === 0 && <Text variant="muted">No transactions for this month.</Text>}
                <View className="flex-row flex-wrap justify-between gap-4">
                  <View className="gap-1">
                    <Text variant="caption">Net</Text>
                    <Text className="font-semibold">{money(net)}</Text>
                    <CurrencyBreakdown totals={net} primary={primary} />
                  </View>
                  <View className="gap-1">
                    <Text variant="caption">Average daily spend</Text>
                    <Text className="font-semibold">{money(average)}</Text>
                    <CurrencyBreakdown totals={average} primary={primary} />
                  </View>
                  <View className="gap-1">
                    <Text variant="caption">Transactions</Text>
                    <Text className="font-semibold">{count}</Text>
                  </View>
                </View>
              </Card>
              <TopCategories rows={top.data ?? []} primary={primary} />
              <BudgetSummaryCard rows={budgets.data ?? []} />
              <RecentTransactions rows={recent.data ?? []} onEdit={edit} onSeeAll={seeAll} />
            </>
          )}
        </>
      )}
    </Screen>
  );
}
