import { useSettingsStore } from '@/store/settingsStore';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl, ScrollView, View } from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  FilterChip,
  Screen,
  SectionTitle,
  SegmentedControl,
  Skeleton,
  StatCard,
  Text,
} from '@/components/ui';
import { useTotalBalance } from '@/features/accounts/hooks';
import { groupTotalsByCurrency, pickDisplayCurrency } from '@/features/dashboard/currency';
import {
  bucketDailyTotals,
  fillMonthlyGaps,
  groupSmallSlices,
  type CategorySlice,
} from '@/features/stats/chartData';
import { BiggestExpenseCard } from '@/features/stats/components/BiggestExpenseCard';
import { CategoryDonut } from '@/features/stats/components/CategoryDonut';
import { CategoryLegend } from '@/features/stats/components/CategoryLegend';
import { MonthlyBarChart } from '@/features/stats/components/MonthlyBarChart';
import { RangeSelector } from '@/features/stats/components/RangeSelector';
import { TrendLineChart } from '@/features/stats/components/TrendLineChart';
import {
  useDailyTotals,
  useExpenseByCategory,
  useMonthlyTotals,
  useRangeSummary,
} from '@/features/transactions/hooks';
import { useTheme } from '@/hooks/useTheme';
import { endOfMonth, getDateRangeForPreset, startOfMonth, type DateRange } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useStatsStore } from '@/store/statsStore';

const options = [
  { value: 'expense', label: 'Expense', tone: 'expense' },
  { value: 'income', label: 'Income', tone: 'income' },
] as const;

const openExpense = (id: string) => router.push({ pathname: '/add-transaction', params: { id } });

function CategoryBreakdown({
  rows,
  currency,
  total,
}: {
  rows: readonly CategorySlice[];
  currency: string;
  total: bigint;
}) {
  const { colors } = useTheme();
  const slices = groupSmallSlices(rows, colors.mutedText);
  const [selected, setSelected] = useState<string>();
  const select = (id: string) => setSelected((previous) => (previous === id ? undefined : id));
  return (
    <Card className="gap-3">
      <SectionTitle>Category breakdown</SectionTitle>
      {slices.length ? (
        <>
          <CategoryDonut
            slices={slices}
            currency={currency}
            total={total}
            selected={selected}
            onSelect={select}
          />
          <CategoryLegend
            slices={slices}
            currency={currency}
            selected={selected}
            onSelect={select}
          />
        </>
      ) : (
        <Text variant="muted">No transactions of this type in this range.</Text>
      )}
    </Card>
  );
}

export default function Stats() {
  const { colors } = useTheme();
  const { selection, type, currency: chosen, setSelection, setType, setCurrency } = useStatsStore();
  const preferred = useSettingsStore((s) => s.defaultCurrency);
  const now = new Date();
  const bounds =
    selection.preset === 'custom' ? selection.range : getDateRangeForPreset(selection.preset, now);
  const range: DateRange = {
    dateFrom: bounds.dateFrom ?? startOfMonth(now).getTime(),
    dateTo: bounds.dateTo ?? endOfMonth(now).getTime(),
  };
  const balances = useTotalBalance();
  const summary = useRangeSummary(range);
  const categories = useExpenseByCategory(range, type);
  const monthly = useMonthlyTotals(range);
  const daily = useDailyTotals(range, type);
  const queries = [balances, summary, categories, monthly, daily];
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
  const currencies = [...groupTotalsByCurrency(balanceRows).keys()];
  const currency =
    chosen && currencies.includes(chosen) ? chosen : pickDisplayCurrency(balanceRows, preferred);
  const active = summary.data?.find((row) => row.currency === currency);
  const total = active?.[type] ?? 0n;
  const months = fillMonthlyGaps(
    monthly.data?.filter((row) => row.currency === currency) ?? [],
    range,
  );
  const trend = bucketDailyTotals(
    daily.data?.filter((row) => row.currency === currency) ?? [],
    range,
  );
  const days = BigInt(trend.days || 1);
  const average = (total + days / 2n) / days;
  const tint = type === 'income' ? colors.income : colors.expense;
  const loading = queries.some((query) => query.isPending);
  const error = queries.some((query) => query.isError);
  const chartKey = `${currency}:${range.dateFrom}:${range.dateTo}`;

  return (
    <Screen
      scroll
      edges={['left', 'right', 'bottom']}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.primary}
        />
      }
    >
      <Text variant="title" accessibilityRole="header">
        Stats
      </Text>
      <SegmentedControl options={options} value={type} onChange={setType} />
      <RangeSelector
        value={selection.preset}
        range={range}
        onPreset={(preset) => setSelection({ preset })}
        onCustom={(next) => setSelection({ preset: 'custom', range: next })}
      />
      {currencies.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {currencies.map((code) => (
            <FilterChip
              key={code}
              label={code}
              selected={code === currency}
              onPress={() => setCurrency(code)}
            />
          ))}
        </ScrollView>
      )}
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
          <Text accessibilityRole="alert">Could not load stats.</Text>
          <Button label="Retry" variant="secondary" onPress={() => void refresh()} />
        </Card>
      ) : loading ? (
        <View
          className="gap-3"
          accessibilityLabel="Loading stats"
          accessibilityState={{ busy: true }}
        >
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </View>
      ) : !active ? (
        <Card>
          <EmptyState
            icon="pie-chart-outline"
            title="No transactions in this range"
            description="Try a different date range or currency."
          />
        </Card>
      ) : (
        <>
          <View className="flex-row gap-3">
            <StatCard
              label={type === 'income' ? 'Total income' : 'Total expense'}
              value={formatMoney(total, currency)}
              icon={type === 'income' ? 'arrow-down' : 'arrow-up'}
              tint={tint}
            />
            <StatCard
              label="Net"
              value={formatMoney(active.net, currency)}
              icon="wallet-outline"
              tint={active.net < 0n ? colors.expense : colors.text}
            />
          </View>
          <View className="flex-row gap-3">
            <StatCard
              label="Transactions"
              value={String(active.transactionCount)}
              icon="list"
              tint={colors.text}
            />
            <StatCard
              label="Daily average"
              value={formatMoney(average, currency)}
              icon="calendar-outline"
              tint={tint}
            />
          </View>
          <CategoryBreakdown
            key={`category:${chartKey}:${type}`}
            rows={categories.data?.filter((row) => row.currency === currency) ?? []}
            currency={currency}
            total={total}
          />
          <MonthlyBarChart key={chartKey} months={months} currency={currency} />
          <TrendLineChart
            key={`trend:${chartKey}:${type}`}
            points={trend.points}
            bucketSize={trend.bucketSize}
            currency={currency}
            type={type}
          />
          <BiggestExpenseCard
            expense={active.biggestExpense}
            currency={currency}
            onOpen={openExpense}
          />
        </>
      )}
    </Screen>
  );
}
